import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { MaterialsTable, type Material } from "@/components/admin-staff/MaterialsTable";

export const dynamic = "force-dynamic";

export default async function MaterialsPage() {
  const supabase = createAdminClient();

  const { data: materials } = await supabase
    .from("materials")
    .select("id, batchId, fileName, materialDesc, materialType, uploadFile, remarks")
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .order("addedDate", { ascending: false });

  const batchIds = [...new Set((materials ?? []).map((m) => m.batchId))];
  const [{ data: batches }, { data: colleges }] = await Promise.all([
    batchIds.length ? supabase.from("batches").select("id, collegeId, batchName").in("id", batchIds) : Promise.resolve({ data: [] }),
    supabase.from("college").select("id, collegeName").eq("deleteStatus", 0),
  ]);
  const collegeName = new Map((colleges ?? []).map((c) => [c.id, c.collegeName]));
  const batchInfo = new Map((batches ?? []).map((b) => [b.id, `${b.batchName} — ${collegeName.get(b.collegeId) ?? "—"}`]));

  const rows: Material[] = (materials ?? []).map((m) => ({
    id: m.id,
    fileName: m.fileName,
    materialDesc: m.materialDesc,
    materialType: m.materialType,
    uploadFile: m.uploadFile,
    batchLabel: batchInfo.get(m.batchId) ?? `Batch #${m.batchId}`,
  }));

  return (
    <div>
      <PageHeader
        title="Materials"
        description="Learning materials shared with batches."
        action={{ label: "Add Material", href: "/admin-staff/materials/new" }}
      />
      <MaterialsTable materials={rows} />
    </div>
  );
}
