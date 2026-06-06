"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";

export type StudentRow = {
  id: number;
  batchId: number;
  membership_no: string;
  studName: string;
  admNo: string | null;
  rollNo: number;
  studDept: string;
  course: string;
  studEmail: string;
  studPhNo: string;
  validity: string | null;
  commManagerId: number | null;
};

export function StudentsTable({ students, batchId }: { students: StudentRow[]; batchId: number }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function toggleCM(s: StudentRow) {
    setBusyId(s.id);
    const res = s.commManagerId
      ? await fetch(`/api/lms/community-managers/${s.commManagerId}`, { method: "DELETE" })
      : await fetch(`/api/lms/community-managers`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ studentId: s.id, batchId }),
        });
    const json = await res.json();
    setBusyId(null);
    if (json.status === "Success") router.refresh();
    else alert(json.status ?? "Failed to update community manager.");
  }

  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString() : "—");

  const columns: Column<StudentRow>[] = [
    {
      key: "studName",
      header: "Student",
      render: (s) => (
        <div>
          <p className="font-medium text-slate-900">
            {s.studName}
            {s.commManagerId && <span className="badge-green ml-2">Community Mgr</span>}
          </p>
          <p className="text-xs text-slate-400">{s.membership_no} · Roll {s.rollNo}</p>
        </div>
      ),
    },
    {
      key: "dept",
      header: "Department",
      render: (s) => (
        <div>
          <p className="text-slate-700">{s.studDept}</p>
          <p className="text-xs text-slate-400">{s.course}</p>
        </div>
      ),
    },
    {
      key: "contact",
      header: "Contact",
      render: (s) => (
        <div>
          <p className="text-slate-700">{s.studEmail}</p>
          <p className="text-xs text-slate-400">{s.studPhNo}</p>
        </div>
      ),
    },
    { key: "validity", header: "Validity", render: (s) => fmt(s.validity) },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (s) => (
        <button
          onClick={() => toggleCM(s)}
          disabled={busyId === s.id}
          className={s.commManagerId ? "btn-secondary px-3 py-1.5" : "btn-primary px-3 py-1.5"}
        >
          {busyId === s.id ? "…" : s.commManagerId ? "Remove CM" : "Make CM"}
        </button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={students}
      searchKeys={["studName", "membership_no", "studEmail", "studDept"]}
      emptyText="No active students in this batch."
    />
  );
}
