"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Reusable batch selector for batch-scoped admin sections (sessions, tasks,
 * materials, …). Navigates to `${basePath}?batchId=<id>`.
 */
export function BatchScopePicker({
  basePath,
  batches,
}: {
  basePath: string;
  batches: { id: number; label: string }[];
}) {
  const router = useRouter();
  const [value, setValue] = useState("");

  return (
    <div className="card max-w-xl space-y-4 p-8">
      <div>
        <label className="label">Select Batch</label>
        <select className="input" value={value} onChange={(e) => setValue(e.target.value)}>
          <option value="">Choose a batch…</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>{b.label}</option>
          ))}
        </select>
      </div>
      <button
        className="btn-primary"
        disabled={!value}
        onClick={() => router.push(`${basePath}?batchId=${value}`)}
      >
        Continue
      </button>
    </div>
  );
}
