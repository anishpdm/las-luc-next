import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/refunds/:id/approve  body: { approvedAmnt }
 * Ported from `refund.controller.js#approveRefund` + model#approveRefund:
 *   - only valid when refundApprovalStatus = 0 and not cancelled
 *   - sets refundApprovalStatus = 1, approvedAmnt, admStaffId
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const id = Number(params.id);
  const { approvedAmnt } = await req.json();
  const admStaffId = profile.role === "admin" ? 0 : profile.ref_id ?? 0;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(approvedAmnt).isValid) errors.approvedAmnt = V.isEmpty(approvedAmnt).message;
  if (!V.isValidAmount(approvedAmnt).isValid) errors.approvedAmnt = V.isValidAmount(approvedAmnt).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: refund } = await supabase
    .from("refund").select("id, studId").eq("id", id).eq("cancelStatus", 0).eq("refundApprovalStatus", 0).maybeSingle();
  if (!refund) return fail("Refund request not found or already processed.");

  const { error } = await supabase
    .from("refund")
    .update({ refundApprovalStatus: 1, approvedAmnt: Number(approvedAmnt), AdmStaffId: admStaffId })
    .eq("id", id);
  if (error) return fail(error.message);

  const { data: student } = await supabase.from("student").select("studName").eq("id", refund.studId).maybeSingle();
  // TODO(email): refundRequestApprovalNotification to the student.
  await logAdminStaff(admStaffId, `Approved Refund For Student : ${student?.studName ?? refund.studId}`);
  return ok();
}
