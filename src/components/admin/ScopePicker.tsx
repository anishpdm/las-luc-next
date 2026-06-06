"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/**
 * Generic dropdown scope selector. Navigates to `${basePath}?${param}=<id>`.
 * Used by batch-scoped and session-scoped admin sections.
 */
export function ScopePicker({
  basePath,
  param,
  label,
  placeholder = "Choose…",
  options,
}: {
  basePath: string;
  param: string;
  label: string;
  placeholder?: string;
  options: { id: number; label: string }[];
}) {
  const router = useRouter();
  const [value, setValue] = useState("");

  return (
    <div className="card max-w-xl space-y-4 p-8">
      <div>
        <label className="label">{label}</label>
        <select className="input" value={value} onChange={(e) => setValue(e.target.value)}>
          <option value="">{placeholder}</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </select>
      </div>
      <button
        className="btn-primary"
        disabled={!value}
        onClick={() => router.push(`${basePath}?${param}=${value}`)}
      >
        Continue
      </button>
    </div>
  );
}
