import { createAdminClient } from "@/lib/supabase/admin";
import type { AppRole } from "@/lib/auth";

/**
 * Helpers for the role types that have a login portal (admin_staff,
 * college_staff). Each such user gets a Supabase Auth account whose
 * `user_metadata` carries { role, ref_id } — the `on_auth_user_created`
 * trigger then creates the matching `lms.profiles` row.
 *
 * The legacy domain tables still keep a bcrypt password column (NOT NULL), so
 * callers hash + store that too; Supabase Auth is what the login flow uses.
 */

export async function createStaffAuthUser(opts: {
  email: string;
  password: string;
  role: AppRole;
  refId: number;
  fullName: string;
}): Promise<{ id: string } | { error: string }> {
  const supabase = createAdminClient();
  const { data, error } = await supabase.auth.admin.createUser({
    email: opts.email,
    password: opts.password,
    email_confirm: true,
    user_metadata: { role: opts.role, ref_id: opts.refId, full_name: opts.fullName },
  });
  if (error || !data.user) return { error: error?.message ?? "Failed to create auth user." };
  return { id: data.user.id };
}

/** Remove the Supabase Auth account tied to a domain row (used on soft-delete). */
export async function deleteStaffAuthUser(role: AppRole, refId: number): Promise<void> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .eq("role", role)
    .eq("ref_id", refId)
    .maybeSingle();
  if (data?.id) {
    await supabase.auth.admin.deleteUser(data.id);
  }
}
