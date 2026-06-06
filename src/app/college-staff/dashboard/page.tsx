import { createAdminClient } from "@/lib/supabase/admin";
import { getCollegeStaffContext } from "@/lib/college-staff";
import { StatCard } from "@/components/ui/StatCard";

export const dynamic = "force-dynamic";

export default async function CollegeStaffDashboard() {
  const ctx = await getCollegeStaffContext();
  const supabase = createAdminClient();

  const { data: batches } = await supabase
    .from("batches").select("id").eq("collegeId", ctx.collegeId).eq("deleteStatus", 0).eq("isActive", 1);
  const batchIds = (batches ?? []).map((b) => b.id);

  const [verified, unverified, sessions] = await Promise.all([
    supabase.from("student").select("id", { count: "exact", head: true })
      .eq("collegeId", ctx.collegeId).eq("deleteStatus", 0).eq("isActive", 1).eq("isVerified", 1),
    supabase.from("student").select("id", { count: "exact", head: true })
      .eq("collegeId", ctx.collegeId).eq("deleteStatus", 0).eq("isActive", 1).eq("emailVerified", 1).eq("isVerified", 0),
    batchIds.length
      ? supabase.from("sessiondetails").select("id", { count: "exact", head: true })
          .in("batchId", batchIds).eq("deleteStatus", 0).eq("isActive", 1).eq("cancelStatus", 0)
      : Promise.resolve({ count: 0 }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">{ctx.collegeName}</h2>
        <p className="mt-1 text-sm text-slate-500">Welcome back, {ctx.staffName}.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Batches" value={batchIds.length} icon="batch" accent="brand" />
        <StatCard label="Verified Students" value={verified.count ?? 0} icon="trainer" accent="emerald" />
        <StatCard label="Pending Verification" value={unverified.count ?? 0} icon="users" accent="amber" />
        <StatCard label="Sessions" value={sessions.count ?? 0} icon="session" accent="brand" />
      </div>
    </div>
  );
}
