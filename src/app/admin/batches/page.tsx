import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { BatchesTable, type Batch } from "@/components/admin/BatchesTable";

export const dynamic = "force-dynamic";

export default async function BatchesPage() {
  const supabase = createAdminClient();

  const [{ data: batches }, { data: colleges }] = await Promise.all([
    supabase
      .from("batches")
      .select("id, collegeId, batchName, regStartDate, regEndDate, batchDesc, batchAmount, registrationStatus")
      .eq("deleteStatus", 0)
      .eq("isActive", 1)
      .order("id", { ascending: false }),
    supabase.from("college").select("id, collegeName").eq("deleteStatus", 0),
  ]);

  const nameById = new Map((colleges ?? []).map((c) => [c.id, c.collegeName]));
  const rows: Batch[] = (batches ?? []).map((b) => ({
    ...b,
    collegeName: nameById.get(b.collegeId) ?? "—",
  }));

  return (
    <div>
      <PageHeader
        title="Batches"
        description="Manage training batches across colleges."
        action={{ label: "Add Batch", href: "/admin/batches/new" }}
      />
      <BatchesTable batches={rows} />
    </div>
  );
}
