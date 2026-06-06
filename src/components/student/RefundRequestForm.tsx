"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function RefundRequestForm() {
  const router = useRouter();
  const [v, setV] = useState({ reason: "", accountNo: "", IFSCCode: "", bankName: "", branchName: "", upiId: "" });
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function set(k: keyof typeof v, val: string) {
    setV((p) => ({ ...p, [k]: val }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setServerError(null);
    const res = await fetch("/api/lms/student/refund", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(v),
    });
    const json = await res.json();
    setBusy(false);
    if (json.status === "Success") {
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  return (
    <form onSubmit={submit} className="card max-w-2xl space-y-5 p-8">
      {serverError && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{serverError}</div>
      )}
      <p className="text-sm text-slate-500">
        The refundable amount is calculated automatically from your payment date (prorated over a year).
      </p>
      <div>
        <label className="label">Reason</label>
        <textarea className="input" rows={2} value={v.reason} onChange={(e) => set("reason", e.target.value)} />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div><label className="label">Account Number</label><input className="input" value={v.accountNo} onChange={(e) => set("accountNo", e.target.value)} /></div>
        <div><label className="label">IFSC Code</label><input className="input" value={v.IFSCCode} onChange={(e) => set("IFSCCode", e.target.value)} /></div>
        <div><label className="label">Bank Name</label><input className="input" value={v.bankName} onChange={(e) => set("bankName", e.target.value)} /></div>
        <div><label className="label">Branch Name</label><input className="input" value={v.branchName} onChange={(e) => set("branchName", e.target.value)} /></div>
        <div className="sm:col-span-2"><label className="label">UPI ID (optional)</label><input className="input" value={v.upiId} onChange={(e) => set("upiId", e.target.value)} /></div>
      </div>
      <button type="submit" disabled={busy} className="btn-primary">{busy ? "Submitting…" : "Request Refund"}</button>
    </form>
  );
}
