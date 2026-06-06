import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { RefundsTable, type RefundRequest } from "@/components/admin/RefundsTable";

export const dynamic = "force-dynamic";

/**
 * Admin → Refunds. Mirrors the legacy getRefundRequests (active, verified
 * students, not cancelled) with the approve → initiate workflow, plus a
 * successful-refunds list (approved + refunded + received).
 */
export default async function RefundsPage() {
  const supabase = createAdminClient();

  const { data: refunds } = await supabase
    .from("refund")
    .select("id, studId, requestedDate, reason, refundAmnt, approvedAmnt, refundApprovalStatus, refundStatus, AmountReceivedStatus, cancelStatus, accountNo, IFSCCode, bankName, branchName, upiId, transactionNo, refundInitiatedDate")
    .eq("cancelStatus", 0)
    .order("requestedDate", { ascending: true });

  const studIds = [...new Set((refunds ?? []).map((r) => r.studId))];
  const { data: students } = studIds.length
    ? await supabase.from("student").select("id, studName, membership_no, collegeId, isActive, isVerified, deleteStatus").in("id", studIds)
    : { data: [] };
  const { data: colleges } = await supabase.from("college").select("id, collegeName");
  const collegeName = new Map((colleges ?? []).map((c) => [c.id, c.collegeName]));
  const studentById = new Map((students ?? []).map((s) => [s.id, s]));

  const rows: RefundRequest[] = (refunds ?? [])
    .map((r) => {
      const s = studentById.get(r.studId);
      if (!s || s.deleteStatus !== 0 || s.isActive !== 1 || s.isVerified !== 1) return null;
      return {
        id: r.id,
        studName: s.studName,
        membershipNo: s.membership_no,
        collegeName: collegeName.get(s.collegeId) ?? "—",
        requestedDate: r.requestedDate as string,
        reason: r.reason,
        refundAmnt: r.refundAmnt,
        approvedAmnt: r.approvedAmnt,
        refundApprovalStatus: r.refundApprovalStatus,
        refundStatus: r.refundStatus ?? 0,
        amountReceivedStatus: r.AmountReceivedStatus,
        accountNo: r.accountNo,
        ifscCode: r.IFSCCode,
        bankName: r.bankName,
        branchName: r.branchName,
        upiId: r.upiId,
        transactionNo: r.transactionNo,
        refundInitiatedDate: r.refundInitiatedDate,
      } as RefundRequest;
    })
    .filter(Boolean) as RefundRequest[];

  const pending = rows.filter((r) => !(r.refundApprovalStatus === 1 && r.refundStatus === 1 && r.amountReceivedStatus === 1));
  const successful = rows.filter((r) => r.refundApprovalStatus === 1 && r.refundStatus === 1 && r.amountReceivedStatus === 1);

  return (
    <div className="space-y-8">
      <div>
        <PageHeader title="Refund Requests" description="Approve and initiate student refund requests." />
        <RefundsTable refunds={pending} mode="requests" />
      </div>
      <div>
        <h2 className="mb-4 text-xl font-bold tracking-tight text-slate-900">Successful Refunds</h2>
        <RefundsTable refunds={successful} mode="successful" />
      </div>
    </div>
  );
}
