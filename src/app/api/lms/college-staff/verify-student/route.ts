import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, logCollegeStaff } from "@/lib/api";

/**
 * POST /api/lms/college-staff/verify-student  body: { studentId }
 * Ported from `clgStaff.controller.js#studentVerificationByCollegeStaff` +
 * model#verifyStudent:
 *   - the student must belong to the staff member's college
 *   - must not already be verified
 *   - sets isVerified = 1
 * The staff member's college is derived from their profile (not trusted input).
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || profile.role !== "college_staff") return fail("Unauthorized User!!");

  const { studentId } = await req.json();
  const supabase = createAdminClient();

  // Resolve this staff member's college.
  const { data: staff } = await supabase
    .from("college_staff").select("collegeId").eq("id", profile.ref_id).maybeSingle();
  if (!staff) return fail("Invalid college staff ID");

  // Association + active check.
  const { data: student } = await supabase
    .from("student")
    .select("id, isVerified, collegeId")
    .eq("id", studentId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .maybeSingle();
  if (!student || student.collegeId !== staff.collegeId) {
    return fail("CollegeStaff and Student are not associated");
  }
  if (student.isVerified === 1) return fail("Student is already verified");

  const { error } = await supabase.from("student").update({ isVerified: 1 }).eq("id", studentId);
  if (error) return fail(error.message);

  await logCollegeStaff(profile.ref_id ?? 0, `Verified Student #${studentId}`);
  return ok(undefined, { status: "Student verification successful" });
}
