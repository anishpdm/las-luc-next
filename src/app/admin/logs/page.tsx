import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { LogsTable, type LogEntry } from "@/components/admin/LogsTable";

export const dynamic = "force-dynamic";

type Tab = "admin-staff" | "college-staff" | "student";

const TABS: { key: Tab; label: string }[] = [
  { key: "admin-staff", label: "Admin Staff" },
  { key: "college-staff", label: "College Staff" },
  { key: "student", label: "Student" },
];

export default async function LogsPage({ searchParams }: { searchParams: { type?: string } }) {
  const tab = (TABS.find((t) => t.key === searchParams.type)?.key ?? "admin-staff") as Tab;
  const supabase = createAdminClient();

  let entries: LogEntry[] = [];

  if (tab === "admin-staff") {
    const { data } = await supabase
      .from("adminstafflog").select("id, AdmStaffId, Action, DateTime").order("DateTime", { ascending: false }).limit(200);
    const { data: staff } = await supabase.from("admin_staff").select("id, AdStaffName");
    const name = new Map((staff ?? []).map((s) => [s.id, s.AdStaffName]));
    entries = (data ?? []).map((r) => ({
      id: r.id,
      who: r.AdmStaffId === 0 ? "Admin" : name.get(r.AdmStaffId) ?? `Staff #${r.AdmStaffId}`,
      action: r.Action,
      at: r.DateTime as string,
    }));
  } else if (tab === "college-staff") {
    const { data } = await supabase
      .from("clgstafflog").select("id, ClgStaffId, Action, DateTime").order("DateTime", { ascending: false }).limit(200);
    const { data: staff } = await supabase.from("college_staff").select("id, collegeStaffName");
    const name = new Map((staff ?? []).map((s) => [s.id, s.collegeStaffName]));
    entries = (data ?? []).map((r) => ({
      id: r.id,
      who: name.get(r.ClgStaffId) ?? `Staff #${r.ClgStaffId}`,
      action: r.Action,
      at: r.DateTime as string,
    }));
  } else {
    const { data } = await supabase
      .from("studentlogs").select("id, StudentId, Action, DateTime").order("DateTime", { ascending: false }).limit(200);
    const { data: students } = await supabase.from("student").select("id, studName");
    const name = new Map((students ?? []).map((s) => [s.id, s.studName]));
    entries = (data ?? []).map((r) => ({
      id: r.id,
      who: name.get(r.StudentId) ?? `Student #${r.StudentId}`,
      action: r.Action,
      at: r.DateTime as string,
    }));
  }

  return (
    <div>
      <PageHeader title="Activity Logs" description="Audit trail across the platform." />
      <div className="mb-4 inline-flex rounded-xl bg-slate-100 p-1">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/logs?type=${t.key}`}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === t.key ? "bg-white text-brand-700 shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>
      <LogsTable entries={entries} />
    </div>
  );
}
