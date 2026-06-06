import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentContext } from "@/lib/student";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";

export const dynamic = "force-dynamic";

export default async function StudentSessions() {
  const ctx = await getStudentContext();
  const supabase = createAdminClient();
  const [{ data: sessions }, { data: trainers }] = await Promise.all([
    supabase.from("sessiondetails")
      .select("id, sessionName, date, time, type, venueORlink, trainerId, cancelStatus")
      .eq("batchId", ctx.student.batchId).eq("deleteStatus", 0).eq("isActive", 1)
      .order("date", { ascending: false }),
    supabase.from("trainersinfo").select("id, trainerName"),
  ]);
  const tName = new Map((trainers ?? []).map((t) => [t.id, t.trainerName]));
  const fmt = (d: string) => new Date(d).toLocaleDateString();
  const rows = (sessions ?? []).map((s) => ({
    session: s.sessionName,
    trainer: tName.get(s.trainerId) ?? "—",
    schedule: `${fmt(s.date)} · ${s.time}`,
    type: s.type,
    where: s.venueORlink,
    status: s.cancelStatus === 1 ? "Cancelled" : "Active",
  }));
  return (
    <div>
      <PageHeader title="Sessions" description={`Sessions for ${ctx.batchName}.`} />
      <DataTable
        rows={rows}
        searchKeys={["session", "trainer", "type"]}
        emptyText="No sessions scheduled yet."
        columns={[
          { key: "session", header: "Session" },
          { key: "trainer", header: "Trainer" },
          { key: "schedule", header: "Schedule" },
          { key: "type", header: "Type" },
          { key: "status", header: "Status" },
        ]}
      />
    </div>
  );
}
