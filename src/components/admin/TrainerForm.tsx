"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type TrainerFormValues = {
  id?: number;
  trainerName: string;
  email: string;
  phoneNumber: string;
  about: string;
  password: string;
  profilePicture: string;
};

export function TrainerForm({ initial }: { initial?: TrainerFormValues }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = useState<TrainerFormValues>(
    initial ?? { trainerName: "", email: "", phoneNumber: "", about: "", password: "", profilePicture: "" },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof TrainerFormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError(null);

    const url = isEdit ? `/api/lms/trainers/${initial!.id}` : "/api/lms/trainers";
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
    if (json.status === "Success" || json.status === "Trainer Details Updated") {
      router.push("/admin/trainers");
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  const err = (k: keyof TrainerFormValues) =>
    errors[k] && <p className="mt-1 text-xs text-red-600">{errors[k]}</p>;

  return (
    <form onSubmit={onSubmit} className="card max-w-3xl space-y-6 p-8">
      {serverError && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{serverError}</div>
      )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="label">Name <span className="text-red-500">*</span></label>
          <input value={values.trainerName} onChange={(e) => set("trainerName", e.target.value)} className="input" />
          {err("trainerName")}
        </div>
        <div>
          <label className="label">Phone <span className="text-red-500">*</span></label>
          <input value={values.phoneNumber} onChange={(e) => set("phoneNumber", e.target.value)} className="input" placeholder="10-digit" />
          {err("phoneNumber")}
        </div>
        <div>
          <label className="label">Email <span className="text-red-500">*</span></label>
          <input
            type="email"
            value={values.email}
            onChange={(e) => set("email", e.target.value)}
            className="input disabled:bg-slate-50"
            disabled={isEdit}
          />
          {err("email")}
          {isEdit && <p className="mt-1 text-xs text-slate-400">Email cannot be changed.</p>}
        </div>
        {!isEdit && (
          <div>
            <label className="label">Password <span className="text-red-500">*</span></label>
            <input type="password" value={values.password} onChange={(e) => set("password", e.target.value)} className="input" />
            {err("password")}
          </div>
        )}
      </div>

      <div>
        <label className="label">Profile Picture Link</label>
        <input value={values.profilePicture} onChange={(e) => set("profilePicture", e.target.value)} className="input" placeholder="https://… (optional)" />
      </div>

      <div>
        <label className="label">About <span className="text-red-500">*</span></label>
        <textarea value={values.about} onChange={(e) => set("about", e.target.value)} rows={3} className="input" />
        {err("about")}
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving…" : isEdit ? "Update Trainer" : "Create Trainer"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}
