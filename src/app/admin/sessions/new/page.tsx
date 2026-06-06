import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { SessionForm } from "@/components/admin/SessionForm";

export const dynamic = "force-dynamic";

export default async function NewSessionPage({
  searchParams,
}: {
  searchParams: { batchId?: string };
}) {
  if (!searchParams.batchId) redirect("/admin/sessions");
  const batchId = Number(searchParams.batchId);

  const supabase = createAdminClient();
  const { data: trainers } = await supabase
    .from("trainersinfo")
    .select("id, trainerName")
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .order("trainerName");

  return (
    <div>
      <PageHeader title="Add Session" description="Schedule a new session for this batch." />
      <SessionForm trainers={trainers ?? []} batchId={batchId} />
    </div>
  );
}
