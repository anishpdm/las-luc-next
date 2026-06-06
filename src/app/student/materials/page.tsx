import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentContext } from "@/lib/student";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";

export const dynamic = "force-dynamic";

export default async function StudentMaterials() {
  const ctx = await getStudentContext();
  const supabase = createAdminClient();
  const { data: materials } = await supabase.from("materials")
    .select("id, fileName, materialDesc, materialType, uploadFile, addedDate")
    .eq("batchId", ctx.student.batchId).eq("deleteStatus", 0).eq("isActive", 1)
    .order("addedDate", { ascending: false });
  const rows = (materials ?? []).map((m) => ({
    file: m.fileName,
    desc: m.materialDesc,
    type: m.materialType,
    link: m.uploadFile ?? "",
  }));
  return (
    <div>
      <PageHeader title="Materials" description={`Learning materials for ${ctx.batchName}.`} />
      <DataTable
        rows={rows}
        searchKeys={["file", "desc", "type"]}
        emptyText="No materials shared yet."
        columns={[
          { key: "file", header: "Material" },
          { key: "desc", header: "Description" },
          { key: "type", header: "Type" },
          { key: "link", header: "Link", render: (r) => r.link ? <a className="text-brand-600 hover:underline" href={r.link as string} target="_blank" rel="noreferrer">Open</a> : "—" },
        ]}
      />
    </div>
  );
}
