"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function MarkAttendance() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await fetch("/api/lms/student/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ attendenceCode: code }),
    });
    const json = await res.json();
    setBusy(false);
    if (json.status === "Success") {
      setFeedback({ ok: true, msg: "Attendance marked successfully." });
      setCode("");
      router.refresh();
    } else {
      const msg = json.status === "Validation failed" ? json.data?.attendanceCode ?? "Invalid code" : json.status;
      setFeedback({ ok: false, msg: msg ?? "Failed to mark attendance." });
    }
  }

  return (
    <form onSubmit={submit} className="card flex flex-wrap items-end gap-4 p-6">
      <div className="flex-1 min-w-[220px]">
        <label className="label">Attendance Code</label>
        <input className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. LUCABC123456" />
      </div>
      <button type="submit" disabled={busy} className="btn-primary">{busy ? "Marking…" : "Mark Present"}</button>
      {feedback && (
        <p className={`w-full text-sm ${feedback.ok ? "text-emerald-600" : "text-red-600"}`}>{feedback.msg}</p>
      )}
    </form>
  );
}
