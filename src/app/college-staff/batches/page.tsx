import { createAdminClient } from "@/lib/supabase/admin";
import { getCollegeStaffContext } from "@/lib/college-staff";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";

export const dynamic = "force-dynamic";

/**
 * College Staff → Batches. Read-only list of the staff member's college
 * batches with verified-student and (past) session counts, mirroring
 * `clgStaff.model.js#viewBatch`.
 */
export default async function CollegeStaffBatches() {
  const ctx = await getCollegeStaffContext();
  const supabase = createAdminClient();

  const { data: batches } = await supabase
    .from("batches")
    .select("id, batchName, regStartDate, regEndDate, batchDesc, batchAmount")
    .eq("collegeId", ctx.collegeId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .order("id", { ascending: false });

  const batchIds = (batches ?? []).map((b) => b.id);
  const [{ data: students }, { data: sessions }] = await Promise.all([
    batchIds.length
      ? supabase.from("student").select("batchId, isVerified").in("batchId", batchIds).eq("deleteStatus", 0)
      : Promise.resolve({ data: [] as { batchId: number; isVerified: number }[] }),
    batchIds.length
      ? supabase.from("sessiondetails").select("batchId").in("batchId", batchIds).eq("deleteStatus", 0).eq("isActive", 1).eq("cancelStatus", 0)
      : Promise.resolve({ data: [] as { batchId: number }[] }),
  ]);

  const verifiedCount = new Map<number, number>();
  for (const s of students ?? []) if (s.isVerified === 1) verifiedCount.set(s.batchId, (verifiedCount.get(s.batchId) ?? 0) + 1);
  const sessionCount = new Map<number, number>();
  for (const s of sessions ?? []) sessionCount.set(s.batchId, (sessionCount.get(s.batchId) ?? 0) + 1);

  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString() : "—");
  const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  const rows = (batches ?? []).map((b) => ({
    batch: b.batchName,
    desc: b.batchDesc ?? "",
    window: `${fmt(b.regStartDate)} → ${fmt(b.regEndDate)}`,
    amount: inr(b.batchAmount),
    verified: verifiedCount.get(b.id) ?? 0,
    sessions: sessionCount.get(b.id) ?? 0,
  }));

  return (
    <div>
      <PageHeader title="Batches" description={`Training batches at ${ctx.collegeName}.`} />
      <DataTable
        rows={rows}
        searchKeys={["batch", "desc"]}
        emptyText="No batches found for your college."
        columns={[
          { key: "batch", header: "Batch" },
          { key: "window", header: "Registration Window" },
          { key: "amount", header: "Amount" },
          { key: "verified", header: "Verified Students" },
          { key: "sessions", header: "Sessions" },
        ]}
      />
    </div>
  );
}
