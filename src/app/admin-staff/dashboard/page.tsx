import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";
import { StatCard } from "@/components/ui/StatCard";

export const dynamic = "force-dynamic";

export default async function AdminStaffDashboard() {
  const profile = await requireRole("admin_staff");
  const supabase = createAdminClient();

  const [materials, pending, evaluated] = await Promise.all([
    supabase.from("materials").select("id", { count: "exact", head: true }).eq("deleteStatus", 0).eq("isActive", 1),
    supabase.from("submit_task").select("id", { count: "exact", head: true }).eq("isEvaluated", 0),
    supabase.from("submit_task").select("id", { count: "exact", head: true }).eq("isEvaluated", 1).eq("admStaffId", profile.ref_id ?? -1),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Welcome, {profile.full_name ?? "Admin Staff"} 👋</h2>
        <p className="mt-1 text-sm text-slate-500">Manage learning materials and evaluate student submissions.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Materials" value={materials.count ?? 0} icon="task" accent="brand" />
        <StatCard label="Pending Evaluations" value={pending.count ?? 0} icon="log" accent="amber" />
        <StatCard label="Evaluated by You" value={evaluated.count ?? 0} icon="task" accent="emerald" />
      </div>
      <div className="flex gap-3">
        <Link href="/admin-staff/materials/new" className="btn-primary">Add Material</Link>
        <Link href="/admin-staff/evaluate" className="btn-secondary">Evaluate Tasks</Link>
      </div>
    </div>
  );
}
