import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { MaterialForm } from "@/components/admin-staff/MaterialForm";

export const dynamic = "force-dynamic";

export default async function EditMaterialPage({ params }: { params: { id: string } }) {
  const supabase = createAdminClient();
  const [{ data: material }, { data: batches }, { data: colleges }] = await Promise.all([
    supabase.from("materials").select("id, batchId, fileName, materialDesc, materialType, remarks, uploadFile").eq("id", Number(params.id)).single(),
    supabase.from("batches").select("id, collegeId, batchName").eq("deleteStatus", 0).eq("isActive", 1),
    supabase.from("college").select("id, collegeName").eq("deleteStatus", 0),
  ]);
  if (!material) notFound();
  const collegeName = new Map((colleges ?? []).map((c) => [c.id, c.collegeName]));
  const options = (batches ?? []).map((b) => ({ id: b.id, label: `${b.batchName} — ${collegeName.get(b.collegeId) ?? "—"}` }));

  return (
    <div>
      <PageHeader title="Edit Material" description={`Update ${material.fileName}.`} />
      <MaterialForm
        batches={options}
        initial={{
          id: material.id,
          batchId: String(material.batchId),
          fileName: material.fileName ?? "",
          materialDesc: material.materialDesc ?? "",
          materialType: material.materialType ?? "Document",
          remarks: material.remarks ?? "",
          uploadFile: material.uploadFile ?? "",
        }}
      />
    </div>
  );
}
