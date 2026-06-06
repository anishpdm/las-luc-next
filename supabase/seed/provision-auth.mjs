/**
 * Provision Supabase Auth accounts for users imported from the legacy MySQL
 * data (0003_data.sql). Run this AFTER the data import.
 *
 * Because Supabase Auth manages its own password hashing, legacy bcrypt hashes
 * are NOT reused — every account is created with a single temporary password
 * (DEFAULT_PASSWORD) and email-confirmed. Tell users to use "forgot password"
 * (or change it after first login). Each account is linked to its domain row
 * via user_metadata { role, ref_id }, and the on_auth_user_created trigger
 * creates the matching lms.profiles row.
 *
 * Usage:
 *   SUPABASE_URL=...  SUPABASE_SERVICE_ROLE_KEY=...  DEFAULT_PASSWORD='Change@123' \
 *   node supabase/seed/provision-auth.mjs
 */
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.DEFAULT_PASSWORD || "Change@123";

if (!url || !key) {
  console.error("Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, key, {
  db: { schema: "lms" },
  auth: { persistSession: false },
});

// table, role, email column, name column, active filter
const SOURCES = [
  { table: "admin", role: "admin", email: "userName", name: null },
  { table: "admin_staff", role: "admin_staff", email: "Email", name: "AdStaffName" },
  { table: "college_staff", role: "college_staff", email: "email", name: "collegeStaffName" },
  { table: "student", role: "student", email: "studEmail", name: "studName" },
  { table: "trainersinfo", role: "trainer", email: "email", name: "trainerName" },
];

let created = 0,
  skipped = 0,
  failed = 0;

for (const src of SOURCES) {
  const cols = ["id", src.email, src.name].filter(Boolean).join(", ");
  let q = supabase.from(src.table).select(cols);
  // domain tables (except admin) carry soft-delete flags
  if (src.table !== "admin") q = q.eq("deleteStatus", 0).eq("isActive", 1);
  const { data, error } = await q;
  if (error) {
    console.error(`! ${src.table}: ${error.message}`);
    continue;
  }

  for (const row of data ?? []) {
    const email = String(row[src.email] || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      skipped++;
      continue;
    }
    const { error: e } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { role: src.role, ref_id: row.id, full_name: src.name ? row[src.name] : email },
    });
    if (e) {
      if (/registered|exists/i.test(e.message)) skipped++;
      else {
        failed++;
        console.error(`  ✗ ${email}: ${e.message}`);
      }
    } else {
      created++;
    }
  }
  console.log(`${src.table}: processed ${data?.length ?? 0}`);
}

console.log(`\nDone. created=${created} skipped=${skipped} failed=${failed}`);
console.log(`All new accounts use the temporary password: "${password}"`);
