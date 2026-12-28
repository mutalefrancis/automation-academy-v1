# Automation Academy V1.0

A small custom academy portal for Vecta Technologies. The first version focuses on:

1. A private Main Hall for academy news, course updates, videos and notices.
2. Tutor/admin workspace for publishing Main Hall posts and viewing academy overview information.
3. Student accounts with administrator approval before access.

## Technology

- React + TypeScript + Vite
- Supabase Auth + PostgreSQL + Row Level Security
- Cloudflare Pages for frontend hosting

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
npm install
cp .env.example .env
```

Create a Supabase project, then add its project URL and publishable/anon key to `.env`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

In Supabase → SQL Editor, run all of `supabase/schema.sql`.

Then start the app:

```bash
npm run dev
```

## Create the first administrator

1. Register your own account through the application.
2. Confirm your email if email confirmation is enabled.
3. In Supabase SQL Editor, run this query with your registration email:

```sql
update public.profiles
set role = 'admin', status = 'approved'
where email = 'your-email@example.com';
```

4. Sign out and sign in again. The Tutor Dashboard and Staff area will be available.

Do not put a Supabase service-role key in `.env` or any browser-side code. The publishable/anon key is intended for the client when Row Level Security is correctly enabled.

## Deploy to Cloudflare Pages

1. Push this project to a GitHub repository.
2. In Cloudflare, create a Pages project and connect the repository.
3. Build command: `npm run build`
4. Build output directory: `dist`
5. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as build environment variables.
6. Add your deployed site URL to Supabase → Authentication → URL Configuration → Site URL / Redirect URLs.

## Current starter scope

Implemented in this starter:

- Login and student self-registration
- Pending approval and blocked-account screens
- Role-aware navigation
- Private Main Hall with category filters
- Published course catalogue
- Tutor/admin dashboard overview
- Main Hall post publishing
- Basic staff directory
- Database schema and baseline RLS policies

Still to build before a real launch:

- Admin learner approval/rejection screen
- Admin tutor/staff creation and role management interface
- Full course create/edit/archive interface
- Enrolment management interface
- Profile editing and password reset flow
- Email notification templates
- Content upload/storage workflow
- Automated tests and security review

## Important security and operational notes

- Main Hall access is restricted to approved accounts by database policy, not merely by hiding frontend routes.
- New signups are always assigned the `student` role and `pending` status by the database trigger.
- Only an existing approved admin can use the database functions to approve students or change roles.
- The first admin must be bootstrapped manually in the Supabase SQL Editor.
- Free hosting/database plans have quotas and may pause inactive projects. Maintain independent database backups before using real learner records.

Additional V1 management screens include learner review (admin approval/rejection), course creation/publishing/archiving, and admin promotion of approved learners to tutor role.
