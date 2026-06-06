import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/refunds/:id/reject  body: { adminRemarks }
 * Ported from `refund.controller.js#rejectRefundRequest` + model#rejectRefund:
 *   - sets cancelStatus = 1, cancelDate = today, adminRemarks, admStaffId
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const id = Number(params.id);
  const { adminRemarks } = await req.json();
  const admStaffId = profile.role === "admin" ? 0 : profile.ref_id ?? 0;

  if (V.isEmpty(adminRemarks).isValid) {
    return validationFailed({ adminRemarks: V.isEmpty(adminRemarks).message });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("refund")
    .update({
      cancelStatus: 1,
      cancelDate: new Date().toISOString().slice(0, 10),
      adminRemarks,
      AdmStaffId: admStaffId,
    })
    .eq("id", id)
    .eq("cancelStatus", 0)
    .select("id")
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("Refund request not found.");

  // TODO(email): refundRejection notification to the student.
  await logAdminStaff(admStaffId, "Rejected Refund");
  return ok(undefined, { status: "Refund Request Cancelled." });
}
