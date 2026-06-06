"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type CollegeOption = { id: number; collegeName: string };

export type BatchFormValues = {
  id?: number;
  collegeId: string;
  batchName: string;
  regStartDate: string;
  regEndDate: string;
  batchDesc: string;
  batchAmount: string;
};

const empty: BatchFormValues = {
  collegeId: "",
  batchName: "",
  regStartDate: "",
  regEndDate: "",
  batchDesc: "",
  batchAmount: "",
};

// Map form field -> server validation error key (mirrors legacy keys, which
// differ between create and update endpoints).
const ERR: Record<string, string[]> = {
  collegeId: ["collegeid"],
  batchName: ["name"],
  regStartDate: ["regstartdate"],
  regEndDate: ["regenddate", "regEndDate"],
  batchDesc: ["batchDesc"],
  batchAmount: ["batchAmount"],
};

export function BatchForm({
  colleges,
  initial,
}: {
  colleges: CollegeOption[];
  initial?: BatchFormValues;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = useState<BatchFormValues>(initial ?? empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof BatchFormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }
  function errFor(key: keyof BatchFormValues) {
    return ERR[key]?.map((k) => errors[k]).find(Boolean);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError(null);

    const url = isEdit ? `/api/lms/batches/${initial!.id}` : "/api/lms/batches";
    const res = await fetch(url, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...values, batchAmount: Number(values.batchAmount) }),
    });
    const json = await res.json();
    setSaving(false);

    if (json.status === "Validation failed" || json.status === "Validation Failed") {
      setErrors(json.data ?? {});
      return;
    }
    if (json.status === "Success" || json.status === "Updated Batch Details") {
      router.push("/admin/batches");
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  return (
    <form onSubmit={onSubmit} className="card max-w-3xl space-y-6 p-8">
      {serverError && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
          {serverError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="label">College <span className="text-red-500">*</span></label>
          <select
            value={values.collegeId}
            onChange={(e) => set("collegeId", e.target.value)}
            className="input"
            disabled={isEdit}
          >
            <option value="">Select a college…</option>
            {colleges.map((c) => (
              <option key={c.id} value={c.id}>{c.collegeName}</option>
            ))}
          </select>
          {errFor("collegeId") && <p className="mt-1 text-xs text-red-600">{errFor("collegeId")}</p>}
        </div>

        <div className="sm:col-span-2">
          <label className="label">Batch Name <span className="text-red-500">*</span></label>
          <input value={values.batchName} onChange={(e) => set("batchName", e.target.value)} className="input" />
          {errFor("batchName") && <p className="mt-1 text-xs text-red-600">{errFor("batchName")}</p>}
        </div>

        <div>
          <label className="label">Registration Start <span className="text-red-500">*</span></label>
          <input type="date" value={values.regStartDate} onChange={(e) => set("regStartDate", e.target.value)} className="input" />
          {errFor("regStartDate") && <p className="mt-1 text-xs text-red-600">{errFor("regStartDate")}</p>}
        </div>

        <div>
          <label className="label">Registration End <span className="text-red-500">*</span></label>
          <input type="date" value={values.regEndDate} onChange={(e) => set("regEndDate", e.target.value)} className="input" />
          {errFor("regEndDate") && <p className="mt-1 text-xs text-red-600">{errFor("regEndDate")}</p>}
        </div>

        <div>
          <label className="label">Amount (₹){isEdit && <span className="text-red-500"> *</span>}</label>
          <input type="number" min={0} value={values.batchAmount} onChange={(e) => set("batchAmount", e.target.value)} className="input" />
          {errFor("batchAmount") && <p className="mt-1 text-xs text-red-600">{errFor("batchAmount")}</p>}
        </div>
      </div>

      <div>
        <label className="label">Description{isEdit && <span className="text-red-500"> *</span>}</label>
        <textarea value={values.batchDesc} onChange={(e) => set("batchDesc", e.target.value)} rows={3} className="input" />
        {errFor("batchDesc") && <p className="mt-1 text-xs text-red-600">{errFor("batchDesc")}</p>}
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving…" : isEdit ? "Update Batch" : "Create Batch"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}
