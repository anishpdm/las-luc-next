"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";

export type SessionRow = {
  id: number;
  batchId: number;
  sessionName: string;
  date: string;
  time: string;
  type: string;
  remarks: string | null;
  venueORlink: string;
  trainerId: number;
  trainerName: string;
  attendenceCode: string;
  cancelStatus: number;
};

export function SessionsTable({ sessions }: { sessions: SessionRow[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function act(s: SessionRow, kind: "cancel" | "delete") {
    const verb = kind === "delete" ? "Delete" : "Cancel";
    if (!confirm(`${verb} session "${s.sessionName}"?`)) return;
    setBusyId(s.id);
    const res = await fetch(
      kind === "delete" ? `/api/lms/sessions/${s.id}` : `/api/lms/sessions/${s.id}/cancel`,
      { method: kind === "delete" ? "DELETE" : "PATCH" },
    );
    const json = await res.json();
    setBusyId(null);
    if (String(json.status).includes("Deleted") || String(json.status).includes("Cancelled")) {
      router.refresh();
    } else {
      alert(json.status ?? `Failed to ${verb.toLowerCase()} session.`);
    }
  }

  const fmtDate = (d: string) => new Date(d).toLocaleDateString();

  const columns: Column<SessionRow>[] = [
    {
      key: "sessionName",
      header: "Session",
      render: (s) => (
        <div>
          <p className="font-medium text-slate-900">{s.sessionName}</p>
          <p className="text-xs text-slate-400">{s.trainerName} · {s.attendenceCode}</p>
        </div>
      ),
    },
    {
      key: "schedule",
      header: "Schedule",
      render: (s) => (
        <span className="text-slate-600">{fmtDate(s.date)} · {s.time}</span>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (s) => <span className="badge-slate">{s.type}</span>,
    },
    {
      key: "cancelStatus",
      header: "Status",
      render: (s) =>
        s.cancelStatus === 1 ? (
          <span className="badge-red">Cancelled</span>
        ) : (
          <span className="badge-green">Active</span>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (s) => (
        <div className="flex justify-end gap-2">
          <Link href={`/admin/sessions/${s.id}/edit`} className="btn-secondary px-3 py-1.5">
            Edit
          </Link>
          {s.cancelStatus !== 1 && (
            <button onClick={() => act(s, "cancel")} disabled={busyId === s.id} className="btn-secondary px-3 py-1.5">
              Cancel
            </button>
          )}
          <button onClick={() => act(s, "delete")} disabled={busyId === s.id} className="btn-danger px-3 py-1.5">
            {busyId === s.id ? "…" : "Delete"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={sessions}
      searchKeys={["sessionName", "trainerName", "attendenceCode"]}
      emptyText="No sessions for this batch yet."
    />
  );
}
