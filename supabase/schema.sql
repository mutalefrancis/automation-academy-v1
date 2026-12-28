-- Automation Academy V1.0
-- Run this in Supabase SQL Editor on a new project.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'New learner',
  email text not null default '',
  phone text,
  avatar_url text,
  role text not null default 'student' check (role in ('admin','tutor','student')),
  status text not null default 'pending' check (status in ('pending','approved','rejected','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  category text not null default 'General',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active','completed','withdrawn')),
  enrolled_at timestamptz not null default now(),
  unique(student_id, course_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  category text not null default 'News' check (category in ('News','Courses','Videos','Notices')),
  link_url text,
  published boolean not null default true,
  author_id uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_status_role_idx on public.profiles(status, role);
create index if not exists posts_published_created_idx on public.posts(published, created_at desc);
create index if not exists courses_status_created_idx on public.courses(status, created_at desc);
create index if not exists enrollments_student_idx on public.enrollments(student_id);

-- Automatically create a pending student profile for every new auth account.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email, phone, role, status)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), 'New learner'),
    coalesce(new.email, ''),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    'student',
    'pending'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Security helper functions avoid recursive profile policies.
create or replace function public.current_user_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$ select role from public.profiles where id = (select auth.uid()) $$;

create or replace function public.current_user_approved()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select exists (select 1 from public.profiles where id = (select auth.uid()) and status = 'approved') $$;

create or replace function public.is_academy_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select public.current_user_role() in ('admin','tutor') and public.current_user_approved() $$;

create or replace function public.is_academy_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select public.current_user_role() = 'admin' and public.current_user_approved() $$;

-- Admin-only actions. These functions are the only normal app route for changing role/status.
create or replace function public.review_student(p_student_id uuid, p_decision text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_academy_admin() then raise exception 'Administrator access required'; end if;
  if p_decision not in ('approved','rejected','suspended') then raise exception 'Invalid decision'; end if;
  update public.profiles set status = p_decision, updated_at = now()
  where id = p_student_id and role = 'student';
  if not found then raise exception 'Student account not found'; end if;
end;
$$;

create or replace function public.set_academy_role(p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_academy_admin() then raise exception 'Administrator access required'; end if;
  if p_role not in ('admin','tutor','student') then raise exception 'Invalid role'; end if;
  update public.profiles set role = p_role, updated_at = now() where id = p_user_id;
  if not found then raise exception 'Account not found'; end if;
end;
$$;

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.posts enable row level security;

-- Profiles: users see their own profile; approved academy managers can view the directory.
drop policy if exists "profile_select_self_or_manager" on public.profiles;
create policy "profile_select_self_or_manager" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or public.is_academy_manager());

drop policy if exists "profile_update_own_safe_fields" on public.profiles;
create policy "profile_update_own_safe_fields" on public.profiles
for update to authenticated
using (id = (select auth.uid()) and status = 'approved')
with check (id = (select auth.uid()) and status = 'approved');

-- Restrict which profile columns an authenticated user can change.
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_url) on public.profiles to authenticated;
grant select on public.profiles to authenticated;

-- Courses: managers manage; approved users can see published courses.
drop policy if exists "courses_read_published_or_manager" on public.courses;
create policy "courses_read_published_or_manager" on public.courses
for select to authenticated
using ((status = 'published' and public.current_user_approved()) or public.is_academy_manager());
drop policy if exists "courses_manager_insert" on public.courses;
create policy "courses_manager_insert" on public.courses
for insert to authenticated with check (public.is_academy_manager() and created_by = (select auth.uid()));
drop policy if exists "courses_manager_update" on public.courses;
create policy "courses_manager_update" on public.courses
for update to authenticated using (public.is_academy_manager()) with check (public.is_academy_manager());
drop policy if exists "courses_admin_delete" on public.courses;
create policy "courses_admin_delete" on public.courses
for delete to authenticated using (public.is_academy_admin());

-- Main Hall: approved accounts only; only tutors/admins can publish and manage posts.
drop policy if exists "posts_read_published_by_approved" on public.posts;
create policy "posts_read_published_by_approved" on public.posts
for select to authenticated using (published = true and public.current_user_approved());
drop policy if exists "posts_manager_insert" on public.posts;
create policy "posts_manager_insert" on public.posts
for insert to authenticated with check (public.is_academy_manager() and author_id = (select auth.uid()));
drop policy if exists "posts_manager_update" on public.posts;
create policy "posts_manager_update" on public.posts
for update to authenticated using (public.is_academy_manager()) with check (public.is_academy_manager());
drop policy if exists "posts_manager_delete" on public.posts;
create policy "posts_manager_delete" on public.posts
for delete to authenticated using (public.is_academy_manager());

-- Enrolments: students see their own; managers can view/manage.
drop policy if exists "enrollments_read_own_or_manager" on public.enrollments;
create policy "enrollments_read_own_or_manager" on public.enrollments
for select to authenticated using ((student_id = (select auth.uid()) and public.current_user_approved()) or public.is_academy_manager());
drop policy if exists "enrollments_manager_insert" on public.enrollments;
create policy "enrollments_manager_insert" on public.enrollments
for insert to authenticated with check (public.is_academy_manager());
drop policy if exists "enrollments_manager_update" on public.enrollments;
create policy "enrollments_manager_update" on public.enrollments
for update to authenticated using (public.is_academy_manager()) with check (public.is_academy_manager());
drop policy if exists "enrollments_admin_delete" on public.enrollments;
create policy "enrollments_admin_delete" on public.enrollments
for delete to authenticated using (public.is_academy_admin());

grant select, insert, update, delete on public.courses to authenticated;
grant select, insert, update, delete on public.posts to authenticated;
grant select, insert, update, delete on public.enrollments to authenticated;
grant execute on function public.review_student(uuid,text) to authenticated;
grant execute on function public.set_academy_role(uuid,text) to authenticated;
grant execute on function public.current_user_role() to authenticated;
grant execute on function public.current_user_approved() to authenticated;
grant execute on function public.is_academy_manager() to authenticated;
grant execute on function public.is_academy_admin() to authenticated;

-- BOOTSTRAP THE FIRST ADMIN:
-- 1. Register your own account through the app.
-- 2. In Supabase SQL Editor, run the following after replacing the email:
-- update public.profiles set role = 'admin', status = 'approved' where email = 'your-email@example.com';
-- Never expose a service-role key in the browser.
