import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole, type Profile } from "@/lib/auth";

export type CollegeStaffContext = {
  profile: Profile;
  staffId: number;
  collegeId: number;
  collegeName: string;
  staffName: string;
};

/**
 * Guards a College Staff page and resolves the staff member's college context
 * (their college is derived from the DB, never from request input).
 */
export async function getCollegeStaffContext(): Promise<CollegeStaffContext> {
  const profile = await requireRole("college_staff");
  const supabase = createAdminClient();

  const { data: staff } = await supabase
    .from("college_staff")
    .select("id, collegeStaffName, collegeId")
    .eq("id", profile.ref_id)
    .single();

  const { data: college } = staff
    ? await supabase.from("college").select("collegeName").eq("id", staff.collegeId).single()
    : { data: null };

  return {
    profile,
    staffId: staff?.id ?? 0,
    collegeId: staff?.collegeId ?? 0,
    collegeName: college?.collegeName ?? "Your College",
    staffName: staff?.collegeStaffName ?? profile.full_name ?? "Staff",
  };
}
