"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";

export type Submission = {
  id: number;
  studName: string;
  membershipNo: string;
  gitLink: string;
  remarks: string;
  subDate: string;
  score: number | null;
  evaluatorRemarks: string | null;
  isEvaluated: number;
};

export function EvaluateTable({ submissions, maxScore }: { submissions: Submission[]; maxScore: number }) {
  const router = useRouter();
  const [active, setActive] = useState<Submission | null>(null);
  const [score, setScore] = useState("");
  const [remarks, setRemarks] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function open(s: Submission) {
    setActive(s);
    setScore(s.score != null ? String(s.score) : "");
    setRemarks(s.evaluatorRemarks ?? "");
    setErrors({});
    setServerError(null);
  }

  async function submit() {
    if (!active) return;
    setBusy(true);
    setErrors({});
    setServerError(null);
    const res = await fetch(`/api/lms/submit-tasks/${active.id}/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ score: Number(score), evaluatorRemarks: remarks }),
    });
    const json = await res.json();
    setBusy(false);
    if (json.status === "Validation failed") {
      setErrors(json.data ?? {});
      return;
    }
    if (String(json.status).includes("evaluated") || String(json.status).includes("updated")) {
      setActive(null);
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  const columns: Column<Submission>[] = [
    {
      key: "studName",
      header: "Student",
      render: (s) => (
        <div>
          <p className="font-medium text-slate-900">{s.studName}</p>
          <p className="text-xs text-slate-400">{s.membershipNo}</p>
        </div>
      ),
    },
    {
      key: "gitLink",
      header: "Submission",
      render: (s) => (
        <a href={s.gitLink} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
          View work
        </a>
      ),
    },
    { key: "subDate", header: "Submitted", render: (s) => new Date(s.subDate).toLocaleDateString() },
    {
      key: "status",
      header: "Status",
      render: (s) =>
        s.isEvaluated === 1 ? (
          <span className="badge-green">Scored {s.score}/{maxScore}</span>
        ) : (
          <span className="badge-amber">Pending</span>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (s) => (
        <button onClick={() => open(s)} className="btn-primary px-3 py-1.5">
          {s.isEvaluated === 1 ? "Re-score" : "Evaluate"}
        </button>
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={submissions}
        searchKeys={["studName", "membershipNo"]}
        emptyText="No submissions to evaluate for this task."
      />

      <Modal open={!!active} title={active?.isEvaluated === 1 ? "Re-score Submission" : "Evaluate Submission"} onClose={() => setActive(null)}>
        {active && (
          <div className="space-y-4">
            {serverError && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{serverError}</div>
            )}
            <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
              <p className="font-medium text-slate-800">{active.studName}</p>
              <a href={active.gitLink} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">{active.gitLink}</a>
              {active.remarks && <p className="mt-1 text-xs">Student remarks: {active.remarks}</p>}
            </div>
            <div>
              <label className="label">Score (max {maxScore})</label>
              <input type="number" min={0} max={maxScore} className="input" value={score} onChange={(e) => setScore(e.target.value)} />
              {errors.score && <p className="mt-1 text-xs text-red-600">{errors.score}</p>}
            </div>
            <div>
              <label className="label">Evaluator Remarks</label>
              <textarea className="input" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setActive(null)} className="btn-secondary">Cancel</button>
              <button onClick={submit} disabled={busy} className="btn-primary">{busy ? "Saving…" : "Save"}</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
