import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/student/attendance  body: { attendenceCode }
 * Ported from `attendence.controller.js#markAttendance` + Session.fetchAttendenceCode
 * + Attendence.markAttendence:
 *   - the code must match an active, non-cancelled session scheduled for TODAY
 *   - flips the student's pre-seeded attendance row to status = 1
 *   - errors if already marked
 * studId is taken from the authenticated profile.
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || profile.role !== "student") return fail("Unauthorized User!!");

  const { attendenceCode } = await req.json();
  const studId = profile.ref_id!;

  if (V.isEmpty(attendenceCode).isValid) {
    return validationFailed({ attendanceCode: V.isEmpty(attendenceCode).message });
  }

  const supabase = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  const { data: session } = await supabase
    .from("sessiondetails")
    .select("id")
    .eq("attendenceCode", attendenceCode)
    .eq("cancelStatus", 0)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .eq("date", today)
    .maybeSingle();
  if (!session) return fail("Invalid Attendance Code");

  const { data: existing } = await supabase
    .from("attendence").select("id").eq("studId", studId).eq("sessionId", session.id).eq("status", 1).maybeSingle();
  if (existing) return fail("Attendance already marked for this session");

  const { error } = await supabase
    .from("attendence").update({ status: 1 }).eq("studId", studId).eq("sessionId", session.id);
  if (error) return fail(error.message);

  return ok();
}
