"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type TaskFormValues = {
  id?: number;
  batchId: string;
  sessionId: string;
  taskTitle: string;
  taskDesc: string;
  taskType: string;
  totalScore: string;
  dueDate: string;
  taskFileUpload: string;
};

const TASK_TYPES = ["Assignment", "Project", "Quiz", "Exercise"];

export function TaskForm({ initial, sessionId, batchId }: { initial?: TaskFormValues; sessionId: number; batchId: number }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = useState<TaskFormValues>(
    initial ?? {
      batchId: String(batchId),
      sessionId: String(sessionId),
      taskTitle: "",
      taskDesc: "",
      taskType: "Assignment",
      totalScore: "",
      dueDate: "",
      taskFileUpload: "",
    },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof TaskFormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError(null);

    const url = isEdit ? `/api/lms/tasks/${initial!.id}` : "/api/lms/tasks";
    const res = await fetch(url, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, totalScore: Number(values.totalScore) }),
    });
    const json = await res.json();
    setSaving(false);

    if (json.status === "Validation failed") {
      setErrors(json.data ?? {});
      return;
    }
    if (json.status === "Success" || json.status === "Task Updated") {
      router.push(`/admin/tasks?sessionId=${values.sessionId}`);
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  const err = (k: keyof TaskFormValues) =>
    errors[k] && <p className="mt-1 text-xs text-red-600">{errors[k]}</p>;

  return (
    <form onSubmit={onSubmit} className="card max-w-3xl space-y-6 p-8">
      {serverError && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{serverError}</div>
      )}

      <div>
        <label className="label">Task Title <span className="text-red-500">*</span></label>
        <input value={values.taskTitle} onChange={(e) => set("taskTitle", e.target.value)} className="input" />
        {err("taskTitle")}
      </div>

      <div>
        <label className="label">Description <span className="text-red-500">*</span></label>
        <textarea value={values.taskDesc} onChange={(e) => set("taskDesc", e.target.value)} rows={3} className="input" />
        {err("taskDesc")}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div>
          <label className="label">Type <span className="text-red-500">*</span></label>
          <select value={values.taskType} onChange={(e) => set("taskType", e.target.value)} className="input">
            {TASK_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          {err("taskType")}
        </div>
        <div>
          <label className="label">Max Score <span className="text-red-500">*</span></label>
          <input type="number" min={1} value={values.totalScore} onChange={(e) => set("totalScore", e.target.value)} className="input" />
          {err("totalScore")}
        </div>
        <div>
          <label className="label">Due Date <span className="text-red-500">*</span></label>
          <input type="date" value={values.dueDate} onChange={(e) => set("dueDate", e.target.value)} className="input" />
          {err("dueDate")}
        </div>
      </div>

      <div>
        <label className="label">Attachment Link</label>
        <input
          value={values.taskFileUpload}
          onChange={(e) => set("taskFileUpload", e.target.value)}
          placeholder="https://… (optional)"
          className="input"
        />
        <p className="mt-1 text-xs text-slate-400">
          File uploads will move to Supabase Storage; paste a link for now.
        </p>
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving…" : isEdit ? "Update Task" : "Create Task"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}
