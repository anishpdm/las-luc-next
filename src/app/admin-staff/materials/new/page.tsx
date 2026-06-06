import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { MaterialForm } from "@/components/admin-staff/MaterialForm";

export const dynamic = "force-dynamic";

export default async function NewMaterialPage() {
  const supabase = createAdminClient();
  const [{ data: batches }, { data: colleges }] = await Promise.all([
    supabase.from("batches").select("id, collegeId, batchName").eq("deleteStatus", 0).eq("isActive", 1),
    supabase.from("college").select("id, collegeName").eq("deleteStatus", 0),
  ]);
  const collegeName = new Map((colleges ?? []).map((c) => [c.id, c.collegeName]));
  const options = (batches ?? []).map((b) => ({ id: b.id, label: `${b.batchName} — ${collegeName.get(b.collegeId) ?? "—"}` }));

  return (
    <div>
      <PageHeader title="Add Material" description="Share a new learning material with a batch." />
      <MaterialForm batches={options} />
    </div>
  );
}
