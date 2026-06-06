"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";

export type StudentTask = {
  id: number;
  taskTitle: string;
  taskDesc: string | null;
  taskType: string;
  totalScore: number;
  dueDate: string | null;
  taskFileUpload: string | null;
  submitted: boolean;
  gitLink: string | null;
  score: number | null;
  isEvaluated: number;
  evaluatorRemarks: string | null;
};

export function StudentTasksTable({ tasks, canSubmit }: { tasks: StudentTask[]; canSubmit: boolean }) {
  const router = useRouter();
  const [active, setActive] = useState<StudentTask | null>(null);
  const [gitLink, setGitLink] = useState("");
  const [remarks, setRemarks] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function open(t: StudentTask) {
    setActive(t);
    setGitLink("");
    setRemarks("");
    setErrors({});
    setServerError(null);
  }

  async function submit() {
    if (!active) return;
    setBusy(true);
    setErrors({});
    setServerError(null);
    const res = await fetch("/api/lms/student/submit-task", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ taskId: active.id, gitLink, remarks }),
    });
    const json = await res.json();
    setBusy(false);
    if (json.status === "Validation failed") {
      setErrors(json.data ?? {});
      return;
    }
    if (json.status === "Success") {
      setActive(null);
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString() : "—");
  const overdue = (d: string | null) => (d ? new Date(d).toISOString().slice(0, 10) < new Date().toISOString().slice(0, 10) : false);

  const columns: Column<StudentTask>[] = [
    {
      key: "taskTitle",
      header: "Task",
      render: (t) => (
        <div>
          <p className="font-medium text-slate-900">{t.taskTitle}</p>
          <p className="line-clamp-1 text-xs text-slate-400">{t.taskDesc}</p>
        </div>
      ),
    },
    { key: "taskType", header: "Type", render: (t) => <span className="badge-slate">{t.taskType}</span> },
    { key: "dueDate", header: "Due", render: (t) => fmt(t.dueDate) },
    {
      key: "status",
      header: "Status",
      render: (t) =>
        t.isEvaluated === 1 ? (
          <span className="badge-green">Scored {t.score}/{t.totalScore}</span>
        ) : t.submitted ? (
          <span className="badge-amber">Submitted</span>
        ) : overdue(t.dueDate) ? (
          <span className="badge-red">Overdue</span>
        ) : (
          <span className="badge-slate">Pending</span>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (t) =>
        t.submitted ? (
          <a href={t.gitLink ?? "#"} target="_blank" rel="noreferrer" className="btn-secondary px-3 py-1.5">View</a>
        ) : canSubmit ? (
          <button onClick={() => open(t)} className="btn-primary px-3 py-1.5">Submit</button>
        ) : (
          <span className="text-xs text-slate-400">Not eligible</span>
        ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        rows={tasks}
        searchKeys={["taskTitle", "taskType"]}
        emptyText="No tasks for your batch yet."
      />

      <Modal open={!!active} title="Submit Task" onClose={() => setActive(null)}>
        {active && (
          <div className="space-y-4">
            {serverError && (
              <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{serverError}</div>
            )}
            <div className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
              <p className="font-medium text-slate-800">{active.taskTitle}</p>
              <p className="text-xs">Due {fmt(active.dueDate)} · Max {active.totalScore}</p>
            </div>
            <div>
              <label className="label">GitHub Link</label>
              <input className="input" value={gitLink} onChange={(e) => setGitLink(e.target.value)} placeholder="https://github.com/you/repo" />
              {errors.gitLink && <p className="mt-1 text-xs text-red-600">{errors.gitLink}</p>}
            </div>
            <div>
              <label className="label">Remarks</label>
              <textarea className="input" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
              {errors.Remarks && <p className="mt-1 text-xs text-red-600">{errors.Remarks}</p>}
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setActive(null)} className="btn-secondary">Cancel</button>
              <button onClick={submit} disabled={busy} className="btn-primary">{busy ? "Submitting…" : "Submit"}</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
