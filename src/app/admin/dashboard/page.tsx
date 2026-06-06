import { createAdminClient } from "@/lib/supabase/admin";
import { StatCard } from "@/components/ui/StatCard";
import { Icon } from "@/components/ui/icons";

export const dynamic = "force-dynamic";

async function count(table: string, filters: Record<string, number> = {}) {
  const supabase = createAdminClient();
  let q = supabase.from(table).select("id", { count: "exact", head: true });
  for (const [k, v] of Object.entries(filters)) q = q.eq(k, v);
  const { count } = await q;
  return count ?? 0;
}

export default async function AdminDashboard() {
  const [colleges, students, batches, collegeStaff, adminStaff, trainers, pendingRefunds] =
    await Promise.all([
      count("college", { deleteStatus: 0 }),
      count("student", { deleteStatus: 0 }),
      count("batches", { deleteStatus: 0 }),
      count("college_staff", { deleteStatus: 0 }),
      count("admin_staff", { deleteStatus: 0 }),
      count("trainersinfo", { deleteStatus: 0 }),
      count("refund", { refundApprovalStatus: 0 }),
    ]);

  const supabase = createAdminClient();
  const { data: recentLogs } = await supabase
    .from("adminstafflog")
    .select("Action, DateTime")
    .order("DateTime", { ascending: false })
    .limit(8);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back 👋</h2>
        <p className="mt-1 text-sm text-slate-500">Here is what is happening across the platform.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Colleges" value={colleges} icon="college" accent="brand" />
        <StatCard label="Students" value={students} icon="trainer" accent="emerald" />
        <StatCard label="Batches" value={batches} icon="batch" accent="amber" />
        <StatCard label="Pending Refunds" value={pendingRefunds} icon="refund" accent="rose" />
        <StatCard label="College Staff" value={collegeStaff} icon="users" accent="brand" />
        <StatCard label="Admin Staff" value={adminStaff} icon="users" accent="emerald" />
        <StatCard label="Trainers" value={trainers} icon="trainer" accent="amber" />
      </div>

      <div className="card p-6">
        <div className="mb-4 flex items-center gap-2">
          <Icon.log className="h-5 w-5 text-brand-600" />
          <h3 className="text-lg font-semibold text-slate-900">Recent Activity</h3>
        </div>
        <ul className="divide-y divide-slate-100">
          {(recentLogs ?? []).length === 0 ? (
            <li className="py-6 text-center text-sm text-slate-400">No activity yet.</li>
          ) : (
            (recentLogs ?? []).map((log, i) => (
              <li key={i} className="flex items-center justify-between py-3 text-sm">
                <span className="text-slate-700">{log.Action}</span>
                <span className="text-slate-400">
                  {new Date(log.DateTime as string).toLocaleString()}
                </span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
