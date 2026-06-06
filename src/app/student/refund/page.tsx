import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentContext } from "@/lib/student";
import { PageHeader } from "@/components/ui/PageHeader";
import { RefundRequestForm } from "@/components/student/RefundRequestForm";

export const dynamic = "force-dynamic";

const inr = (n: number | null) =>
  n == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default async function StudentRefund() {
  const ctx = await getStudentContext();
  const supabase = createAdminClient();

  const { data: refund } = await supabase
    .from("refund")
    .select("id, requestedDate, reason, refundAmnt, approvedAmnt, refundApprovalStatus, refundStatus, AmountReceivedStatus, cancelStatus, transactionNo, adminRemarks")
    .eq("studId", ctx.student.id)
    .order("requestedDate", { ascending: false })
    .limit(1)
    .maybeSingle();

  // An active (non-cancelled) request blocks new requests, mirroring the API.
  const hasActive = refund && refund.cancelStatus === 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Refund" description="Request a refund and track its status." />

      {refund && (
        <div className="card max-w-2xl space-y-3 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-900">Latest Request</h3>
            {refund.cancelStatus === 1 ? (
              <span className="badge-red">Rejected / Cancelled</span>
            ) : refund.refundStatus === 1 ? (
              <span className="badge-green">Refunded</span>
            ) : refund.refundApprovalStatus === 1 ? (
              <span className="badge-amber">Approved</span>
            ) : (
              <span className="badge-slate">Under Progress</span>
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <dt className="text-slate-500">Requested</dt>
            <dd className="text-slate-900">{new Date(refund.requestedDate).toLocaleDateString()}</dd>
            <dt className="text-slate-500">Requested Amount</dt>
            <dd className="text-slate-900">{inr(refund.refundAmnt)}</dd>
            <dt className="text-slate-500">Approved Amount</dt>
            <dd className="text-slate-900">{inr(refund.approvedAmnt)}</dd>
            {refund.transactionNo && (<><dt className="text-slate-500">Transaction</dt><dd className="text-slate-900">{refund.transactionNo}</dd></>)}
            {refund.adminRemarks && (<><dt className="text-slate-500">Remarks</dt><dd className="text-slate-900">{refund.adminRemarks}</dd></>)}
          </dl>
        </div>
      )}

      {hasActive ? (
        <div className="card max-w-2xl p-6 text-sm text-slate-500">
          You already have an active refund request. You can submit a new one once it is resolved.
        </div>
      ) : (
        <RefundRequestForm />
      )}
    </div>
  );
}
