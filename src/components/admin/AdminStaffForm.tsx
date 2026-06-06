"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type AdminStaffFormValues = {
  id?: number;
  AdStaffName: string;
  PhNo: string;
  Address: string;
  AadharNo: string;
  Email: string;
  Password: string;
};

const ERR: Record<string, string[]> = {
  AdStaffName: ["name"],
  PhNo: ["mobile", "PhNo"],
  Address: ["address"],
  AadharNo: ["aadharno"],
  Email: ["email"],
  Password: ["password"],
};

export function AdminStaffForm({ initial }: { initial?: AdminStaffFormValues }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = useState<AdminStaffFormValues>(
    initial ?? { AdStaffName: "", PhNo: "", Address: "", AadharNo: "", Email: "", Password: "" },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof AdminStaffFormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }
  const errFor = (key: keyof AdminStaffFormValues) =>
    ERR[key]?.map((k) => errors[k]).find(Boolean);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError(null);

    const url = isEdit ? `/api/lms/admin-staff/${initial!.id}` : "/api/lms/admin-staff";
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
    if (json.status === "Success" || json.status === "Admin Staff Updated") {
      router.push("/admin/admin-staff");
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  const field = (label: string, key: keyof AdminStaffFormValues, type = "text") => (
    <div>
      <label className="label">{label} <span className="text-red-500">*</span></label>
      <input type={type} value={values[key]} onChange={(e) => set(key, e.target.value)} className="input" />
      {errFor(key) && <p className="mt-1 text-xs text-red-600">{errFor(key)}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="card max-w-3xl space-y-6 p-8">
      {serverError && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">{serverError}</div>
      )}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {field("Name", "AdStaffName")}
        {field("Phone", "PhNo")}
        <div className="sm:col-span-2">
          <label className="label">Address <span className="text-red-500">*</span></label>
          <textarea value={values.Address} onChange={(e) => set("Address", e.target.value)} rows={2} className="input" />
          {errFor("Address") && <p className="mt-1 text-xs text-red-600">{errFor("Address")}</p>}
        </div>
        {field("Aadhar Number", "AadharNo")}
        <div>
          <label className="label">Email <span className="text-red-500">*</span></label>
          <input
            type="email"
            value={values.Email}
            onChange={(e) => set("Email", e.target.value)}
            className="input disabled:bg-slate-50"
            disabled={isEdit}
          />
          {errFor("Email") && <p className="mt-1 text-xs text-red-600">{errFor("Email")}</p>}
          {isEdit && <p className="mt-1 text-xs text-slate-400">Email cannot be changed.</p>}
        </div>
        {!isEdit && field("Password", "Password", "password")}
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving…" : isEdit ? "Update Admin Staff" : "Create Admin Staff"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}
