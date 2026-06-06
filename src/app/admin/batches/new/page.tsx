import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { BatchForm } from "@/components/admin/BatchForm";

export const dynamic = "force-dynamic";

export default async function NewBatchPage() {
  const supabase = createAdminClient();
  const { data: colleges } = await supabase
    .from("college")
    .select("id, collegeName")
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .order("collegeName");

  return (
    <div>
      <PageHeader title="Add Batch" description="Create a new training batch." />
      <BatchForm colleges={colleges ?? []} />
    </div>
  );
}
