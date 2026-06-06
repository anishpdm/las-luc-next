import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { SessionForm } from "@/components/admin/SessionForm";

export const dynamic = "force-dynamic";

export default async function EditSessionPage({ params }: { params: { id: string } }) {
  const supabase = createAdminClient();

  const [{ data: session }, { data: trainers }] = await Promise.all([
    supabase
      .from("sessiondetails")
      .select("id, batchId, sessionName, date, time, type, remarks, venueORlink, trainerId")
      .eq("id", Number(params.id))
      .single(),
    supabase.from("trainersinfo").select("id, trainerName").eq("deleteStatus", 0).eq("isActive", 1).order("trainerName"),
  ]);

  if (!session) notFound();

  return (
    <div>
      <PageHeader title="Edit Session" description={`Update ${session.sessionName}.`} />
      <SessionForm
        trainers={trainers ?? []}
        batchId={session.batchId}
        initial={{
          id: session.id,
          batchId: String(session.batchId),
          sessionName: session.sessionName ?? "",
          date: session.date ?? "",
          time: session.time ?? "",
          type: session.type ?? "Online",
          remarks: session.remarks ?? "",
          venueORlink: session.venueORlink ?? "",
          trainerId: String(session.trainerId),
        }}
      />
    </div>
  );
}
