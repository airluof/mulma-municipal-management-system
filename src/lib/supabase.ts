import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database.types';

const projectUrl =
  import.meta.env.VITE_SUPABASE_URL || 'https://awyjcugfshdznlvgzzwo.supabase.co';
const publishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_vNBIEEQg1STYVHTkYdMVQw_m-W-9FyY';

export const supabase = createClient<Database>(projectUrl, publishableKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
});
