import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { BatchForm } from "@/components/admin/BatchForm";

export const dynamic = "force-dynamic";

export default async function EditBatchPage({ params }: { params: { id: string } }) {
  const supabase = createAdminClient();

  const [{ data: batch }, { data: colleges }] = await Promise.all([
    supabase
      .from("batches")
      .select("id, collegeId, batchName, regStartDate, regEndDate, batchDesc, batchAmount")
      .eq("id", Number(params.id))
      .single(),
    supabase.from("college").select("id, collegeName").eq("deleteStatus", 0).order("collegeName"),
  ]);

  if (!batch) notFound();

  return (
    <div>
      <PageHeader title="Edit Batch" description={`Update details for ${batch.batchName}.`} />
      <BatchForm
        colleges={colleges ?? []}
        initial={{
          id: batch.id,
          collegeId: String(batch.collegeId),
          batchName: batch.batchName ?? "",
          regStartDate: batch.regStartDate ?? "",
          regEndDate: batch.regEndDate ?? "",
          batchDesc: batch.batchDesc ?? "",
          batchAmount: String(batch.batchAmount ?? ""),
        }}
      />
    </div>
  );
}
