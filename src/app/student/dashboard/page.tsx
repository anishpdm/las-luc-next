import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentContext } from "@/lib/student";
import { StatCard } from "@/components/ui/StatCard";

export const dynamic = "force-dynamic";

export default async function StudentDashboard() {
  const ctx = await getStudentContext();
  const supabase = createAdminClient();
  const s = ctx.student;
  const today = new Date().toISOString().slice(0, 10);

  const [upcoming, tasks, submissions, attendance] = await Promise.all([
    supabase.from("sessiondetails").select("id", { count: "exact", head: true })
      .eq("batchId", s.batchId).eq("deleteStatus", 0).eq("isActive", 1).eq("cancelStatus", 0).gte("date", today),
    supabase.from("task").select("id", { count: "exact", head: true })
      .eq("batchId", s.batchId).eq("deleteStatus", 0).eq("isActive", 1),
    supabase.from("submit_task").select("id", { count: "exact", head: true }).eq("studId", s.id),
    supabase.from("attendence").select("status").eq("studId", s.id),
  ]);

  const total = attendance.data?.length ?? 0;
  const present = (attendance.data ?? []).filter((a) => a.status === 1).length;
  const pct = total ? Math.round((present / total) * 100) : 0;

  return (
    <div className="space-y-8">
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Hi {s.studName} 👋</h2>
          <p className="mt-1 text-sm text-slate-500">
            {ctx.batchName} · {ctx.collegeName} · {s.membership_no}
          </p>
        </div>
        <span className={s.isVerified === 1 ? "badge-green" : "badge-amber"}>
          {s.isVerified === 1 ? "Verified" : "Pending Verification"}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Upcoming Sessions" value={upcoming.count ?? 0} icon="session" accent="brand" />
        <StatCard label="Tasks" value={tasks.count ?? 0} icon="task" accent="amber" />
        <StatCard label="Submissions" value={submissions.count ?? 0} icon="log" accent="emerald" />
        <StatCard label="Attendance" value={`${pct}%`} icon="users" accent="brand" />
      </div>
    </div>
  );
}
