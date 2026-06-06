"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";

export type Trainer = {
  id: number;
  trainerName: string;
  email: string;
  phoneNumber: string;
  about: string;
  profilePicture: string | null;
};

export function TrainersTable({ trainers }: { trainers: Trainer[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function remove(t: Trainer) {
    if (!confirm(`Delete trainer "${t.trainerName}"?`)) return;
    setBusyId(t.id);
    const res = await fetch(`/api/lms/trainers/${t.id}`, { method: "DELETE" });
    const json = await res.json();
    setBusyId(null);
    if (json.status === "Trainer Deleted.") router.refresh();
    else alert(json.status ?? "Failed to delete trainer.");
  }

  const columns: Column<Trainer>[] = [
    {
      key: "trainerName",
      header: "Trainer",
      render: (t) => (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
            {t.trainerName.slice(0, 2).toUpperCase()}
          </span>
          <div>
            <p className="font-medium text-slate-900">{t.trainerName}</p>
            <p className="line-clamp-1 text-xs text-slate-400">{t.about}</p>
          </div>
        </div>
      ),
    },
    { key: "email", header: "Email" },
    { key: "phoneNumber", header: "Phone" },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (t) => (
        <div className="flex justify-end gap-2">
          <Link href={`/admin/trainers/${t.id}/edit`} className="btn-secondary px-3 py-1.5">Edit</Link>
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
      rows={trainers}
      searchKeys={["trainerName", "email", "phoneNumber"]}
      emptyText="No trainers yet. Click “Add Trainer” to create one."
    />
  );
}
