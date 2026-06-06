"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type CollegeFormValues = {
  id?: number;
  collegeName: string;
  collegeCode: string;
  collegeAddress: string;
  email: string;
  collegeMobileNumber: string;
  collegePhNo: string;
  website: string;
};

const empty: CollegeFormValues = {
  collegeName: "",
  collegeCode: "",
  collegeAddress: "",
  email: "",
  collegeMobileNumber: "",
  collegePhNo: "",
  website: "",
};

export function CollegeForm({ initial }: { initial?: CollegeFormValues }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = useState<CollegeFormValues>(initial ?? empty);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof CollegeFormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError(null);

    const url = isEdit ? `/api/lms/colleges/${initial!.id}` : "/api/lms/colleges";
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
    if (json.status === "Success" || json.status === "College Details Updated") {
      router.push("/admin/colleges");
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  const field = (
    label: string,
    key: keyof CollegeFormValues,
    opts: { type?: string; required?: boolean; placeholder?: string } = {},
  ) => (
    <div>
      <label className="label">{label}{opts.required && <span className="text-red-500"> *</span>}</label>
      <input
        type={opts.type ?? "text"}
        value={values[key]}
        onChange={(e) => set(key, e.target.value)}
        placeholder={opts.placeholder}
        className="input"
      />
      {errors[errKey(key)] && <p className="mt-1 text-xs text-red-600">{errors[errKey(key)]}</p>}
    </div>
  );

  return (
    <form onSubmit={onSubmit} className="card max-w-3xl space-y-6 p-8">
      {serverError && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
          {serverError}
        </div>
      )}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {field("College Name", "collegeName", { required: true })}
        {field("College Code", "collegeCode", { required: true, placeholder: "UPPERCASE" })}
        {field("Email", "email", { type: "email", required: true })}
        {field("Mobile Number", "collegeMobileNumber", { required: true, placeholder: "10-digit" })}
        {field("Phone Number", "collegePhNo")}
        {field("Website", "website", { placeholder: "https://" })}
      </div>
      <div>
        <label className="label">Address <span className="text-red-500">*</span></label>
        <textarea
          value={values.collegeAddress}
          onChange={(e) => set("collegeAddress", e.target.value)}
          rows={3}
          className="input"
        />
        {errors.address && <p className="mt-1 text-xs text-red-600">{errors.address}</p>}
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving…" : isEdit ? "Update College" : "Create College"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
}

// Map form field name -> server validation error key (mirrors legacy keys).
function errKey(key: keyof CollegeFormValues): string {
  const map: Record<string, string> = {
    collegeName: "name",
    collegeCode: "code",
    collegeAddress: "address",
    email: "email",
    collegeMobileNumber: "mobile",
    collegePhNo: "phone",
    website: "website",
  };
  return map[key as string] ?? (key as string);
}
