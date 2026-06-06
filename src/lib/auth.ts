import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type AppRole =
  | "admin"
  | "admin_staff"
  | "college_staff"
  | "student"
  | "trainer";

export type Profile = {
  id: string;
  role: AppRole;
  ref_id: number | null;
  email: string | null;
  full_name: string | null;
};

const LOGIN_PATH: Record<AppRole, string> = {
  admin: "/admin/login",
  admin_staff: "/admin-staff/login",
  college_staff: "/college-staff/login",
  student: "/student/login",
  trainer: "/admin/login",
};

/** Returns the logged-in user's profile, or null if unauthenticated. */
export async function getProfile(): Promise<Profile | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  // Read the profile with the service role so it works regardless of RLS.
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("id, role, ref_id, email, full_name")
    .eq("id", user.id)
    .single();

  return (data as Profile) ?? null;
}

/**
 * Guard for a page/route: ensures there is a logged-in user with the given
 * role. Redirects to the correct login page otherwise. Returns the profile.
 */
export async function requireRole(role: AppRole): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect(LOGIN_PATH[role]);
  if (profile.role !== role) redirect(LOGIN_PATH[role]);
  return profile;
}
