import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, logStudent } from "@/lib/api";

/**
 * POST /api/lms/student/refund — create a refund request.
 * Ported from `refund.controller.js#createRefundRequest` + model#createRefundRequest:
 *   - no existing active (cancelStatus=0) request
 *   - none cancelled within the last week
 *   - must have a payment on record
 *   - refundAmnt = (lastPayment / 365) * remainingDays, where
 *     remainingDays = 365 - (daysSincePayment - 1); expires after a year
 * studId is taken from the authenticated profile.
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || profile.role !== "student") return fail("Unauthorized User!!");

  const studId = profile.ref_id!;
  const { reason, accountNo, IFSCCode, bankName, branchName, upiId } = await req.json();
  const supabase = createAdminClient();

  const { data: active } = await supabase
    .from("refund").select("id").eq("studId", studId).eq("cancelStatus", 0).maybeSingle();
  if (active) return fail("A refund request already exists for the student.");

  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const { data: recentCancel } = await supabase
    .from("refund").select("id").eq("studId", studId).eq("cancelStatus", 1).gt("cancelDate", weekAgo).maybeSingle();
  if (recentCancel) {
    return fail("A refund request was recently cancelled. Please wait for one week before creating a new request.");
  }

  const { data: payment } = await supabase
    .from("payment").select("paymentDate, rpAmount").eq("studId", studId).order("paymentDate", { ascending: false }).limit(1).maybeSingle();
  if (!payment) return fail("No payment history found for the student.");

  const daysSince =
    Math.floor((Date.now() - new Date(payment.paymentDate).getTime()) / 86400000) - 1;
  if (daysSince < 0) return fail("Error calculating days since payment start.");

  const remaining = 365 - daysSince;
  if (remaining <= 0) return fail("Refund request expired. Payment date is greater than one year.");

  const refundAmnt = Number(((payment.rpAmount / 365) * remaining).toFixed(1)) || 0;

  const { data, error } = await supabase
    .from("refund")
    .insert({ studId, reason, accountNo, IFSCCode, bankName, branchName, upiId, refundAmnt })
    .select()
    .single();
  if (error) return fail("Failed to create refund request.");

  await logStudent(studId, "Refund request sent");
  return ok(data);
}
