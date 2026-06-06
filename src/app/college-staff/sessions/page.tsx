import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCollegeStaffContext } from "@/lib/college-staff";
import { PageHeader } from "@/components/ui/PageHeader";
import { ScopePicker } from "@/components/admin/ScopePicker";
import { DataTable } from "@/components/ui/DataTable";

export const dynamic = "force-dynamic";

/** College Staff → Sessions. Batch-scoped, read-only session schedule. */
export default async function CollegeStaffSessions({
  searchParams,
}: {
  searchParams: { batchId?: string };
}) {
  const ctx = await getCollegeStaffContext();
  const supabase = createAdminClient();
  const batchId = searchParams.batchId ? Number(searchParams.batchId) : null;

  const { data: batches } = await supabase
    .from("batches").select("id, batchName")
    .eq("collegeId", ctx.collegeId).eq("deleteStatus", 0).eq("isActive", 1).order("batchName");
  const batchOptions = (batches ?? []).map((b) => ({ id: b.id, label: b.batchName }));

  // Guard: the chosen batch must belong to this staff member's college.
  const allowed = batchId !== null && batchOptions.some((b) => b.id === batchId);

  if (!allowed) {
    return (
      <div>
        <PageHeader title="Sessions" description="Pick a batch to view its sessions." />
        <ScopePicker basePath="/college-staff/sessions" param="batchId" label="Select Batch" placeholder="Choose a batch…" options={batchOptions} />
      </div>
    );
  }

  const [{ data: sessions }, { data: trainers }] = await Promise.all([
    supabase
      .from("sessiondetails")
      .select("id, sessionName, date, time, type, venueORlink, trainerId, cancelStatus")
      .eq("batchId", batchId)
      .eq("deleteStatus", 0)
      .eq("isActive", 1)
      .order("date", { ascending: false }),
    supabase.from("trainersinfo").select("id, trainerName"),
  ]);
  const trainerName = new Map((trainers ?? []).map((t) => [t.id, t.trainerName]));
  const fmt = (d: string) => new Date(d).toLocaleDateString();

  const rows = (sessions ?? []).map((s) => ({
    session: s.sessionName,
    trainer: trainerName.get(s.trainerId) ?? "—",
    schedule: `${fmt(s.date)} · ${s.time}`,
    type: s.type,
    status: s.cancelStatus === 1 ? "Cancelled" : "Active",
  }));

  return (
    <div>
      <PageHeader title="Sessions" description={batchOptions.find((b) => b.id === batchId)?.label} />
      <div className="mb-4">
        <Link href="/college-staff/sessions" className="text-sm text-brand-600 hover:underline">← Change batch</Link>
      </div>
      <DataTable
        rows={rows}
        searchKeys={["session", "trainer"]}
        emptyText="No sessions for this batch."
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
