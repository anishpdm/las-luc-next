import { createClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client — SERVER ONLY. Bypasses RLS.
 * This is where the ported business logic runs (the equivalent of the old
 * Express models talking directly to MySQL). Never import this into a
 * Client Component.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      db: { schema: "lms" },
      auth: { autoRefreshToken: false, persistSession: false },
    },
  );
}
