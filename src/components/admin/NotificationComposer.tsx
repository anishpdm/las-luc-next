"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function NotificationComposer({ batches }: { batches: { id: number; label: string }[] }) {
  const router = useRouter();
  const [batchId, setBatchId] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setErrors({});
    setFeedback(null);

    const res = await fetch("/api/lms/notifications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ batchId, title, message }),
    });
    const json = await res.json();
    setSending(false);

    if (json.status === "Validation failed") {
      setErrors(json.data ?? {});
      return;
    }
    if (json.status === "Success") {
      setTitle("");
      setMessage("");
      setBatchId("");
      setFeedback("Notification sent successfully.");
      router.refresh();
      return;
    }
    setFeedback(json.message ?? json.status ?? "Something went wrong.");
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-5 p-6">
      <h3 className="text-lg font-semibold text-slate-900">Compose</h3>
      {feedback && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700 ring-1 ring-emerald-100">
          {feedback}
        </div>
      )}
      <div>
        <label className="label">Batch <span className="text-red-500">*</span></label>
        <select className="input" value={batchId} onChange={(e) => setBatchId(e.target.value)}>
          <option value="">Select a batch…</option>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        {errors.batchId && <p className="mt-1 text-xs text-red-600">{errors.batchId}</p>}
      </div>
      <div>
        <label className="label">Title <span className="text-red-500">*</span></label>
        <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
        {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
      </div>
      <div>
        <label className="label">Message <span className="text-red-500">*</span></label>
        <textarea className="input" rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
        {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
      </div>
      <button type="submit" disabled={sending} className="btn-primary w-full">
        {sending ? "Sending…" : "Send Notification"}
      </button>
    </form>
  );
}
