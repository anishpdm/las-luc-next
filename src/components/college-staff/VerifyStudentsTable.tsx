"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";

export type PendingStudent = {
  id: number;
  studName: string;
  batchName: string;
  studDept: string;
  course: string;
  rollNo: number;
  studEmail: string;
  studPhNo: string;
};

export function VerifyStudentsTable({ students }: { students: PendingStudent[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function verify(s: PendingStudent) {
    if (!confirm(`Verify ${s.studName}? This enrolls them in the program.`)) return;
    setBusyId(s.id);
    const res = await fetch("/api/lms/college-staff/verify-student", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ studentId: s.id }),
    });
    const json = await res.json();
    setBusyId(null);
    if (json.status === "Success") router.refresh();
    else alert(json.status ?? "Failed to verify student.");
  }

  const columns: Column<PendingStudent>[] = [
    {
      key: "studName",
      header: "Student",
      render: (s) => (
        <div>
          <p className="font-medium text-slate-900">{s.studName}</p>
          <p className="text-xs text-slate-400">{s.batchName} · Roll {s.rollNo}</p>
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
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (s) => (
        <button onClick={() => verify(s)} disabled={busyId === s.id} className="btn-primary px-3 py-1.5">
          {busyId === s.id ? "…" : "Verify"}
        </button>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={students}
      searchKeys={["studName", "studEmail", "studDept"]}
      emptyText="No students pending verification. 🎉"
    />
  );
}
