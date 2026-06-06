"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import { DataTable, type Column } from "@/components/ui/DataTable";

export type Material = {
  id: number;
  fileName: string;
  materialDesc: string;
  materialType: string;
  uploadFile: string | null;
  batchLabel: string;
};

export function MaterialsTable({ materials }: { materials: Material[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<number | null>(null);

  async function remove(m: Material) {
    if (!confirm(`Delete material "${m.fileName}"?`)) return;
    setBusyId(m.id);
    const res = await fetch(`/api/lms/materials/${m.id}`, { method: "DELETE" });
    const json = await res.json();
    setBusyId(null);
    if (json.status === "Material Deleted.") router.refresh();
    else alert(json.status ?? "Failed to delete material.");
  }

  const columns: Column<Material>[] = [
    {
      key: "fileName",
      header: "Material",
      render: (m) => (
        <div>
          <p className="font-medium text-slate-900">{m.fileName}</p>
          <p className="line-clamp-1 text-xs text-slate-400">{m.materialDesc}</p>
        </div>
      ),
    },
    { key: "batchLabel", header: "Batch" },
    { key: "materialType", header: "Type", render: (m) => <span className="badge-slate">{m.materialType}</span> },
    {
      key: "uploadFile",
      header: "File",
      render: (m) =>
        m.uploadFile ? (
          <a href={m.uploadFile} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">Open</a>
        ) : "—",
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      render: (m) => (
        <div className="flex justify-end gap-2">
          <Link href={`/admin-staff/materials/${m.id}/edit`} className="btn-secondary px-3 py-1.5">Edit</Link>
          <button onClick={() => remove(m)} disabled={busyId === m.id} className="btn-danger px-3 py-1.5">
            {busyId === m.id ? "…" : "Delete"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={materials}
      searchKeys={["fileName", "materialType", "batchLabel"]}
      emptyText="No materials yet. Click “Add Material” to create one."
    />
  );
}
