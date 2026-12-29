import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey && !url.includes('YOUR_PROJECT'));
export const supabase = isSupabaseConfigured
  ? createClient(url!, anonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storageKey: 'automation-academy-auth',
        flowType: 'pkce',
      },
    })
  : null;

export type UserRole = 'admin' | 'tutor' | 'student';
export type AccountStatus = 'pending' | 'approved' | 'rejected' | 'suspended';
export type Profile = {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  phone: string | null;
  avatar_url: string | null;
  requested_role?: 'student' | 'tutor';
  tutor_bio?: string | null;
  created_at: string;
};