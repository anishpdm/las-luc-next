/**
 * Seed an Admin login backed by Supabase Auth.
 *
 * Because the app now uses Supabase Auth (not the legacy bcrypt `admin` table),
 * each admin needs an auth user. This script creates one and the trigger in
 * 0002_auth_rls.sql auto-creates the matching `lms.profiles` row (role=admin).
 *
 * Usage:
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... \
 *   ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='Str0ng!Pass' \
 *   node supabase/seed/create-admin.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!url || !key || !email || !password) {
  console.error("Missing env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_EMAIL, ADMIN_PASSWORD");
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: { role: "admin", full_name: "Administrator" },
});

if (error) {
  console.error("Failed:", error.message);
  process.exit(1);
}
console.log("✅ Admin created:", data.user.email, "(id:", data.user.id + ")");
console.log("   Profile row is created automatically by the on_auth_user_created trigger.");
