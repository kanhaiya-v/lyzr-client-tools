import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Server-only credentials (never exposed to the client).
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

let cached: SupabaseClient | null = null;

/**
 * Returns a service-role Supabase client (bypasses RLS). Throws if the
 * server env vars are not configured. Use only in server code (route handlers).
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error(
      "Supabase is not configured (missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY)."
    );
  }
  if (!cached) {
    cached = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  }
  return cached;
}
