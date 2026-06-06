"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";

export type TaskRow = {
  id: number;
  batchId: number;
  sessionId: number;
  taskTitle: string;
  taskDesc: string | null;
  taskType: string;
  totalScore: number;
  dueDate: string | null;
  taskFileUpload: string | null;
};

export function TasksTable({ tasks }: { tasks: TaskRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function remove(t: TaskRow) {
    if (!confirm(`Delete task "${t.taskTitle}"?`)) return;
    setBusyId(t.id);
    const res = await fetch(`/api/lms/tasks/${t.id}`, { method: "DELETE" });
    const json = await res.json();
    setBusyId(null);
    if (json.status === "Task Deleted.") router.refresh();
    else alert(json.status ?? "Failed to delete task.");
  }

  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString() : "—");

  const columns: Column<TaskRow>[] = [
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
    { key: "totalScore", header: "Max Score" },
    { key: "dueDate", header: "Due", render: (t) => fmt(t.dueDate) },
    {
      key: "taskFileUpload",
      header: "Attachment",
      render: (t) =>
        t.taskFileUpload ? (
          <a href={t.taskFileUpload} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
            View
          </a>
        ) : (
          "—"
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (t) => (
        <div className="flex justify-end gap-2">
          <Link href={`/admin/tasks/${t.id}/edit`} className="btn-secondary px-3 py-1.5">Edit</Link>
          <button onClick={() => remove(t)} disabled={busyId === t.id} className="btn-danger px-3 py-1.5">
            {busyId === t.id ? "…" : "Delete"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={tasks}
      searchKeys={["taskTitle", "taskType"]}
      emptyText="No tasks for this session yet."
    />
  );
}
