"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type BatchOption = { id: number; label: string };

export type MaterialFormValues = {
  id?: number;
  batchId: string;
  fileName: string;
  materialDesc: string;
  materialType: string;
  remarks: string;
  uploadFile: string;
};

const TYPES = ["Document", "Video", "Link", "Slide", "Code"];
const ERR: Record<string, string[]> = { uploadFile: ["website"] };

export function MaterialForm({ batches, initial }: { batches: BatchOption[]; initial?: MaterialFormValues }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = useState<MaterialFormValues>(
    initial ?? { batchId: "", fileName: "", materialDesc: "", materialType: "Document", remarks: "", uploadFile: "" },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof MaterialFormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }
  const errFor = (key: keyof MaterialFormValues) =>
    errors[key] ?? ERR[key]?.map((k) => errors[k]).find(Boolean);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError(null);

    const url = isEdit ? `/api/lms/materials/${initial!.id}` : "/api/lms/materials";
    const res = await fetch(url, {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });
    const json = await res.json();
    setSaving(false);

    if (json.status === "Validation failed") {
      setErrors(json.data ?? {});
      return;
    }
    if (json.status === "Success" || json.status === "Material Updated") {
      router.push("/admin-staff/materials");
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  return (
    <form onSubmit={onSubmit} className="card max-w-3xl space-y-6 p-8">
      {serverError && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{serverError}</div>
      )}
      <div>
        <label className="label">Batch <span className="text-red-500">*</span></label>
        <select className="input" value={values.batchId} onChange={(e) => set("batchId", e.target.value)} disabled={isEdit}>
          <option value="">Select a batch…</option>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.label}</option>)}
        </select>
        {errFor("batchId") && <p className="mt-1 text-xs text-red-600">{errFor("batchId")}</p>}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="label">File Name <span className="text-red-500">*</span></label>
          <input className="input" value={values.fileName} onChange={(e) => set("fileName", e.target.value)} />
          {errFor("fileName") && <p className="mt-1 text-xs text-red-600">{errFor("fileName")}</p>}
        </div>
        <div>
          <label className="label">Type <span className="text-red-500">*</span></label>
          <select className="input" value={values.materialType} onChange={(e) => set("materialType", e.target.value)}>
            {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          {errFor("materialType") && <p className="mt-1 text-xs text-red-600">{errFor("materialType")}</p>}
        </div>
      </div>

      <div>
        <label className="label">Description <span className="text-red-500">*</span></label>
        <textarea className="input" rows={2} value={values.materialDesc} onChange={(e) => set("materialDesc", e.target.value)} />
        {errFor("materialDesc") && <p className="mt-1 text-xs text-red-600">{errFor("materialDesc")}</p>}
      </div>

      <div>
        <label className="label">Remarks <span className="text-red-500">*</span></label>
        <input className="input" value={values.remarks} onChange={(e) => set("remarks", e.target.value)} />
        {errFor("remarks") && <p className="mt-1 text-xs text-red-600">{errFor("remarks")}</p>}
      </div>

      <div>
        <label className="label">File Link</label>
        <input className="input" value={values.uploadFile} onChange={(e) => set("uploadFile", e.target.value)} placeholder="https://… (Supabase Storage later)" />
        {errFor("uploadFile") && <p className="mt-1 text-xs text-red-600">{errFor("uploadFile")}</p>}
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving…" : isEdit ? "Update Material" : "Add Material"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}
