import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/refunds/:id/initiate  body: { approvedAmnt, transactionNo, adminRemarks }
 * Ported from `refund.controller.js#initiateRefundRequest` + model#initiateRefund:
 *   - only valid when refundApprovalStatus = 1 and not cancelled
 *   - sets approvedAmnt, transactionNo, adminRemarks, refundStatus = 1,
 *     refundInitiatedDate = today, admStaffId
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const id = Number(params.id);
  const { approvedAmnt, transactionNo, adminRemarks } = await req.json();
  const admStaffId = profile.role === "admin" ? 0 : profile.ref_id ?? 0;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(adminRemarks).isValid) errors.adminRemarks = V.isEmpty(adminRemarks).message;
  if (V.isEmpty(transactionNo).isValid) errors.transactionNo = V.isEmpty(transactionNo).message;
  if (V.isEmpty(approvedAmnt).isValid) errors.approvedAmnt = V.isEmpty(approvedAmnt).message;
  if (!V.isValidAmount(approvedAmnt).isValid) errors.approvedAmnt = V.isValidAmount(approvedAmnt).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: refund } = await supabase
    .from("refund").select("id, studId").eq("id", id).eq("cancelStatus", 0).eq("refundApprovalStatus", 1).maybeSingle();
  if (!refund) return fail("Refund must be approved before it can be initiated.");

  const { error } = await supabase
    .from("refund")
    .update({
      approvedAmnt: Number(approvedAmnt),
      transactionNo,
      adminRemarks,
      refundStatus: 1,
      refundInitiatedDate: new Date().toISOString().slice(0, 10),
      AdmStaffId: admStaffId,
    })
    .eq("id", id);
  if (error) return fail(error.message);

  // TODO(email): refundRequestInitiated notification to the student.
  await logAdminStaff(admStaffId, "Initiated Refund");
  return ok();
}
