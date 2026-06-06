"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";

export type Staff = {
  id: number;
  name: string;
  phone: string;
  email: string;
  address?: string;
  aadhar?: string;
  subtitle?: string;
};

/**
 * Shared table for staff-style user lists (admin staff, college staff).
 * `apiBase` is the DELETE endpoint root, `editBase` the edit page root.
 */
export function StaffTable({
  staff,
  apiBase,
  editBase,
  deletedStatus,
}: {
  staff: Staff[];
  apiBase: string;
  editBase: string;
  deletedStatus: string;
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function remove(s: Staff) {
    if (!confirm(`Delete "${s.name}"? Their login will be removed.`)) return;
    setBusyId(s.id);
    const res = await fetch(`${apiBase}/${s.id}`, { method: "DELETE" });
    const json = await res.json();
    setBusyId(null);
    if (json.status === deletedStatus) router.refresh();
    else alert(json.status ?? "Failed to delete.");
  }

  const columns: Column<Staff>[] = [
    {
      key: "name",
      header: "Name",
      render: (s) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
            {s.name.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <p className="font-medium text-slate-900">{s.name}</p>
            {s.subtitle && <p className="text-xs text-slate-400">{s.subtitle}</p>}
          </div>
        </div>
      ),
    },
    { key: "email", header: "Email" },
    { key: "phone", header: "Phone" },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (s) => (
        <div className="flex justify-end gap-2">
          <Link href={`${editBase}/${s.id}/edit`} className="btn-secondary px-3 py-1.5">Edit</Link>
          <button onClick={() => remove(s)} disabled={busyId === s.id} className="btn-danger px-3 py-1.5">
            {busyId === s.id ? "…" : "Delete"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={staff}
      searchKeys={["name", "email", "phone"]}
      emptyText="No records yet."
    />
  );
}
