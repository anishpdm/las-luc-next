"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";

export type RefundRequest = {
  id: number;
  studName: string;
  membershipNo: string;
  collegeName: string;
  requestedDate: string;
  reason: string | null;
  refundAmnt: number;
  approvedAmnt: number | null;
  refundApprovalStatus: number;
  refundStatus: number;
  amountReceivedStatus: number;
  accountNo: string | null;
  ifscCode: string | null;
  bankName: string | null;
  branchName: string | null;
  upiId: string | null;
  transactionNo: string | null;
  refundInitiatedDate: string | null;
};

type Action = "approve" | "initiate" | "reject";

const inr = (n: number | null) =>
  n == null ? "—" : new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString() : "—");

export function RefundsTable({ refunds, mode }: { refunds: RefundRequest[]; mode: "requests" | "successful" }) {
  const router = useRouter();
  const [active, setActive] = useState<{ refund: RefundRequest; action: Action } | null>(null);
  const [form, setForm] = useState<{ approvedAmnt: string; transactionNo: string; adminRemarks: string }>({
    approvedAmnt: "",
    transactionNo: "",
    adminRemarks: "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function open(refund: RefundRequest, action: Action) {
    setActive({ refund, action });
    setForm({ approvedAmnt: String(refund.approvedAmnt ?? refund.refundAmnt ?? ""), transactionNo: "", adminRemarks: "" });
    setErrors({});
    setServerError(null);
  }

  async function submit() {
    if (!active) return;
    setBusy(true);
    setErrors({});
    setServerError(null);

    const { refund, action } = active;
    const payload =
      action === "approve"
        ? { approvedAmnt: Number(form.approvedAmnt) }
        : action === "initiate"
        ? { approvedAmnt: Number(form.approvedAmnt), transactionNo: form.transactionNo, adminRemarks: form.adminRemarks }
        : { adminRemarks: form.adminRemarks };

    const res = await fetch(`/api/lms/refunds/${refund.id}/${action}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const json = await res.json();
    setBusy(false);

    if (json.status === "Validation failed") {
      setErrors(json.data ?? {});
      return;
    }
    if (json.status === "Success" || json.status === "Refund Request Cancelled.") {
      setActive(null);
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  const statusBadge = (r: RefundRequest) => {
    if (r.refundStatus === 1 && r.amountReceivedStatus === 1) return <span className="badge-green">Completed</span>;
    if (r.refundStatus === 1) return <span className="badge-amber">Initiated</span>;
    if (r.refundApprovalStatus === 1) return <span className="badge-amber">Approved</span>;
    return <span className="badge-slate">Under Progress</span>;
  };

  const baseColumns: Column<RefundRequest>[] = [
    {
      key: "studName",
      header: "Student",
      render: (r) => (
        <div>
          <p className="font-medium text-slate-900">{r.studName}</p>
          <p className="text-xs text-slate-400">{r.membershipNo} · {r.collegeName}</p>
        </div>
      ),
    },
    { key: "refundAmnt", header: "Requested", render: (r) => inr(r.refundAmnt) },
    { key: "approvedAmnt", header: "Approved", render: (r) => inr(r.approvedAmnt) },
  ];

  const columns: Column<RefundRequest>[] =
    mode === "successful"
      ? [
          ...baseColumns,
          { key: "transactionNo", header: "Transaction", render: (r) => r.transactionNo ?? "—" },
          { key: "refundInitiatedDate", header: "Refunded On", render: (r) => fmt(r.refundInitiatedDate) },
        ]
      : [
          ...baseColumns,
          { key: "requestedDate", header: "Requested On", render: (r) => fmt(r.requestedDate) },
          { key: "status", header: "Status", render: statusBadge },
          {
            key: "actions",
            header: "",
            className: "text-right",
            render: (r) => (
              <div className="flex justify-end gap-2">
                {r.refundApprovalStatus === 0 && (
                  <button onClick={() => open(r, "approve")} className="btn-primary px-3 py-1.5">Approve</button>
                )}
                {r.refundApprovalStatus === 1 && r.refundStatus === 0 && (
                  <button onClick={() => open(r, "initiate")} className="btn-primary px-3 py-1.5">Initiate</button>
                )}
                <button onClick={() => open(r, "reject")} className="btn-danger px-3 py-1.5">Reject</button>
              </div>
            ),
          },
        ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={refunds}
        searchKeys={["studName", "membershipNo", "collegeName"]}
        emptyText={mode === "successful" ? "No completed refunds yet." : "No pending refund requests."}
      />

      <Modal
        open={!!active}
        title={
          active?.action === "approve" ? "Approve Refund" : active?.action === "initiate" ? "Initiate Refund" : "Reject Refund"
        }
        onClose={() => setActive(null)}
      >
        {active && (
          <div className="space-y-4">
            {serverError && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{serverError}</div>
            )}
            <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
              <p className="font-medium text-slate-800">{active.refund.studName}</p>
              <p>Requested: {inr(active.refund.refundAmnt)}</p>
              {active.action === "initiate" && (
                <p className="mt-1 text-xs">
                  {active.refund.bankName
                    ? `${active.refund.bankName} · A/C ${active.refund.accountNo} · IFSC ${active.refund.ifscCode}`
                    : active.refund.upiId
                    ? `UPI: ${active.refund.upiId}`
                    : "No bank details on file"}
                </p>
              )}
            </div>

            {active.action !== "reject" && (
              <div>
                <label className="label">Approved Amount (₹)</label>
                <input
                  type="number"
                  className="input"
                  value={form.approvedAmnt}
                  onChange={(e) => setForm((f) => ({ ...f, approvedAmnt: e.target.value }))}
                />
                {errors.approvedAmnt && <p className="mt-1 text-xs text-red-600">{errors.approvedAmnt}</p>}
              </div>
            )}

            {active.action === "initiate" && (
              <div>
                <label className="label">Transaction Number</label>
                <input
                  className="input"
                  value={form.transactionNo}
                  onChange={(e) => setForm((f) => ({ ...f, transactionNo: e.target.value }))}
                />
                {errors.transactionNo && <p className="mt-1 text-xs text-red-600">{errors.transactionNo}</p>}
              </div>
            )}

            {(active.action === "initiate" || active.action === "reject") && (
              <div>
                <label className="label">Remarks</label>
                <textarea
                  className="input"
                  rows={2}
                  value={form.adminRemarks}
                  onChange={(e) => setForm((f) => ({ ...f, adminRemarks: e.target.value }))}
                />
                {errors.adminRemarks && <p className="mt-1 text-xs text-red-600">{errors.adminRemarks}</p>}
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setActive(null)} className="btn-secondary">Cancel</button>
              <button
                onClick={submit}
                disabled={busy}
                className={active.action === "reject" ? "btn-danger" : "btn-primary"}
              >
                {busy ? "Saving…" : active.action === "approve" ? "Approve" : active.action === "initiate" ? "Initiate" : "Reject"}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
