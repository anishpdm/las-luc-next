"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";

export type College = {
  id: number;
  collegeName: string;
  collegeCode: string;
  email: string;
  collegeMobileNumber: string;
  collegeAddress: string;
  website: string | null;
  collegePhNo: string | null;
  isActive: number;
  registrationStatus: number;
};

export function CollegesTable({ colleges }: { colleges: College[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function remove(c: College) {
    if (!confirm(`Delete "${c.collegeName}"? This can be restored later.`)) return;
    setBusyId(c.id);
    const res = await fetch(`/api/lms/colleges/${c.id}`, { method: "DELETE" });
    const json = await res.json();
    setBusyId(null);
    if (json.status === "College deleted.") {
      router.refresh();
    } else {
      alert(json.status ?? "Failed to delete college.");
    }
  }

  const columns: Column<College>[] = [
    {
      key: "collegeName",
      header: "College",
      render: (c) => (
        <div>
          <p className="font-medium text-slate-900">{c.collegeName}</p>
          <p className="text-xs text-slate-400">{c.collegeAddress}</p>
        </div>
      ),
    },
    {
      key: "collegeCode",
      header: "Code",
      render: (c) => <span className="badge-slate">{c.collegeCode}</span>,
    },
    { key: "email", header: "Email" },
    { key: "collegeMobileNumber", header: "Mobile" },
    {
      key: "registrationStatus",
      header: "Registration",
      render: (c) =>
        c.registrationStatus === 1 ? (
          <span className="badge-green">Open</span>
        ) : (
          <span className="badge-amber">Closed</span>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (c) => (
        <div className="flex justify-end gap-2">
          <Link href={`/admin/colleges/${c.id}/edit`} className="btn-secondary px-3 py-1.5">
            Edit
          </Link>
          <button
            onClick={() => remove(c)}
            disabled={busyId === c.id}
            className="btn-danger px-3 py-1.5"
          >
            {busyId === c.id ? "…" : "Delete"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={colleges}
      searchKeys={["collegeName", "collegeCode", "email", "collegeMobileNumber"]}
      emptyText="No colleges yet. Click “Add College” to create one."
    />
  );
}
