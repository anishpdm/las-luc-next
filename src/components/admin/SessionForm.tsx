"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export type TrainerOption = { id: number; trainerName: string };

export type SessionFormValues = {
  id?: number;
  batchId: string;
  sessionName: string;
  date: string;
  time: string;
  type: string;
  remarks: string;
  venueORlink: string;
  trainerId: string;
};

const SESSION_TYPES = ["Online", "Offline", "Recorded"];

export function SessionForm({
  trainers,
  initial,
  batchId,
}: {
  trainers: TrainerOption[];
  initial?: SessionFormValues;
  batchId: number;
}) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);
  const [values, setValues] = useState<SessionFormValues>(
    initial ?? {
      batchId: String(batchId),
      sessionName: "",
      date: "",
      time: "",
      type: "Online",
      remarks: "",
      venueORlink: "",
      trainerId: "",
    },
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function set<K extends keyof SessionFormValues>(key: K, val: string) {
    setValues((v) => ({ ...v, [key]: val }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setServerError(null);

    const url = isEdit ? `/api/lms/sessions/${initial!.id}` : "/api/lms/sessions";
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
    if (json.status === "Success" || json.status === "Session Updated") {
      router.push(`/admin/sessions?batchId=${values.batchId}`);
      router.refresh();
      return;
    }
    setServerError(json.status ?? "Something went wrong.");
  }

  const err = (k: keyof SessionFormValues) =>
    errors[k] && <p className="mt-1 text-xs text-red-600">{errors[k]}</p>;

  return (
    <form onSubmit={onSubmit} className="card max-w-3xl space-y-6 p-8">
      {serverError && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-100">
          {serverError}
        </div>
      )}

      <div>
        <label className="label">Session Name <span className="text-red-500">*</span></label>
        <input value={values.sessionName} onChange={(e) => set("sessionName", e.target.value)} className="input" />
        {err("sessionName")}
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label className="label">Date <span className="text-red-500">*</span></label>
          <input type="date" value={values.date} onChange={(e) => set("date", e.target.value)} className="input" />
          {err("date")}
        </div>
        <div>
          <label className="label">Time <span className="text-red-500">*</span></label>
          <input type="time" value={values.time} onChange={(e) => set("time", e.target.value)} className="input" />
          {err("time")}
        </div>
        <div>
          <label className="label">Type <span className="text-red-500">*</span></label>
          <select value={values.type} onChange={(e) => set("type", e.target.value)} className="input">
            {SESSION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          {err("type")}
        </div>
        <div>
          <label className="label">Trainer <span className="text-red-500">*</span></label>
          <select value={values.trainerId} onChange={(e) => set("trainerId", e.target.value)} className="input">
            <option value="">Select a trainer…</option>
            {trainers.map((t) => <option key={t.id} value={t.id}>{t.trainerName}</option>)}
          </select>
          {err("trainerId")}
        </div>
      </div>

      <div>
        <label className="label">Venue / Link <span className="text-red-500">*</span></label>
        <input
          value={values.venueORlink}
          onChange={(e) => set("venueORlink", e.target.value)}
          placeholder={values.type === "Offline" ? "Venue address" : "Meeting / recording link"}
          className="input"
        />
        {err("venueORlink")}
      </div>

      <div>
        <label className="label">Remarks</label>
        <textarea value={values.remarks} onChange={(e) => set("remarks", e.target.value)} rows={2} className="input" />
      </div>

      <div className="flex gap-3">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Saving…" : isEdit ? "Update Session" : "Create Session"}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">Cancel</button>
      </div>
    </form>
  );
}
