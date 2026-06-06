"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type CollegeOption = { id: number; collegeName: string };

export type CollegeStaffFormValues = {
  id?: number;
  collegeId: string;
  collegeStaffName: string;
  email: string;
  phNo: string;
  aadharNo: string;
  clgStaffAddress: string;
  department: string;
  password: string;
  profilePic: string;
};

const ERR: Record<string, string[]> = {
  collegeId: ["id"],
  collegeStaffName: ["name"],
  clgStaffAddress: ["address"],
  email: ["email"],
  phNo: ["mobile", "phNo"],
  department: ["dept", "department"],
  password: ["password"],
  aadharNo: ["aadharnumber"],
};

export function CollegeStaffForm({ colleges, initial }: { colleges: CollegeOption[]; initial?: CollegeStaffFormValues }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = useState<CollegeStaffFormValues>(
    initial ?? {
      collegeId: "",
      collegeStaffName: "",
      email: "",
      phNo: "",
      aadharNo: "",
      clgStaffAddress: "",
      department: "",
      password: "",
      profilePic: "",
    },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof CollegeStaffFormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }
  const errFor = (key: keyof CollegeStaffFormValues) => ERR[key]?.map((k) => errors[k]).find(Boolean);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError(null);

    const url = isEdit ? `/api/lms/college-staff/${initial!.id}` : "/api/lms/college-staff";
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
    if (json.status === "Success" || json.status === "College Staff Updated") {
      router.push("/admin/college-staff");
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  const field = (label: string, key: keyof CollegeStaffFormValues, type = "text") => (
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
        <div className="sm:col-span-2">
          <label className="label">College <span className="text-red-500">*</span></label>
          <select className="input" value={values.collegeId} onChange={(e) => set("collegeId", e.target.value)} disabled={isEdit}>
            <option value="">Select a college…</option>
            {colleges.map((c) => <option key={c.id} value={c.id}>{c.collegeName}</option>)}
          </select>
          {errFor("collegeId") && <p className="mt-1 text-xs text-red-600">{errFor("collegeId")}</p>}
        </div>
        {field("Name", "collegeStaffName")}
        {field("Department", "department")}
        {field("Phone", "phNo")}
        {field("Aadhar Number", "aadharNo")}
        <div className="sm:col-span-2">
          <label className="label">Address <span className="text-red-500">*</span></label>
          <textarea value={values.clgStaffAddress} onChange={(e) => set("clgStaffAddress", e.target.value)} rows={2} className="input" />
          {errFor("clgStaffAddress") && <p className="mt-1 text-xs text-red-600">{errFor("clgStaffAddress")}</p>}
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
          {errFor("email") && <p className="mt-1 text-xs text-red-600">{errFor("email")}</p>}
          {isEdit && <p className="mt-1 text-xs text-slate-400">Email cannot be changed.</p>}
        </div>
        {!isEdit && field("Password", "password", "password")}
      </div>

      <div>
        <label className="label">Profile Picture Link</label>
        <input value={values.profilePic} onChange={(e) => set("profilePic", e.target.value)} className="input" placeholder="https://… (optional)" />
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving…" : isEdit ? "Update College Staff" : "Create College Staff"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}
