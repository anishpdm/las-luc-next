"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";

export type Batch = {
  id: number;
  collegeId: number;
  collegeName: string;
  batchName: string;
  regStartDate: string | null;
  regEndDate: string | null;
  batchDesc: string | null;
  batchAmount: number;
  registrationStatus: number;
};

export function BatchesTable({ batches }: { batches: Batch[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function remove(b: Batch) {
    if (!confirm(`Delete batch "${b.batchName}"?`)) return;
    setBusyId(b.id);
    const res = await fetch(`/api/lms/batches/${b.id}`, { method: "DELETE" });
    const json = await res.json();
    setBusyId(null);
    if (json.status === "Batch Deleted.") router.refresh();
    else alert(json.status ?? "Failed to delete batch.");
  }

  async function toggleRegistration(b: Batch) {
    setBusyId(b.id);
    const res = await fetch(`/api/lms/batches/${b.id}/registration`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ open: b.registrationStatus !== 1 }),
    });
    const json = await res.json();
    setBusyId(null);
    if (String(json.status).startsWith("Registration")) router.refresh();
    else alert(json.status ?? "Failed to update registration.");
  }

  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString() : "—");
  const inr = (n: number) =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  const columns: Column<Batch>[] = [
    {
      key: "batchName",
      header: "Batch",
      render: (b) => (
        <div>
          <p className="font-medium text-slate-900">{b.batchName}</p>
          <p className="text-xs text-slate-400">{b.collegeName}</p>
        </div>
      ),
    },
    {
      key: "reg",
      header: "Registration Window",
      render: (b) => (
        <span className="text-slate-600">
          {fmt(b.regStartDate)} → {fmt(b.regEndDate)}
        </span>
      ),
    },
    { key: "batchAmount", header: "Amount", render: (b) => inr(b.batchAmount) },
    {
      key: "registrationStatus",
      header: "Status",
      render: (b) => (
        <button onClick={() => toggleRegistration(b)} disabled={busyId === b.id} title="Toggle registration">
          {b.registrationStatus === 1 ? (
            <span className="badge-green">Open</span>
          ) : (
            <span className="badge-amber">Closed</span>
          )}
        </button>
      ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (b) => (
        <div className="flex justify-end gap-2">
          <Link href={`/admin/batches/${b.id}/edit`} className="btn-secondary px-3 py-1.5">
            Edit
          </Link>
          <button onClick={() => remove(b)} disabled={busyId === b.id} className="btn-danger px-3 py-1.5">
            {busyId === b.id ? "…" : "Delete"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={batches}
      searchKeys={["batchName", "collegeName"]}
      emptyText="No batches yet. Click “Add Batch” to create one."
    />
  );
}
