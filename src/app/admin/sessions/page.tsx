import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { BatchScopePicker } from "@/components/admin/BatchScopePicker";
import { SessionsTable, type SessionRow } from "@/components/admin/SessionsTable";

export const dynamic = "force-dynamic";

export default async function SessionsPage({
  searchParams,
}: {
  searchParams: { batchId?: string };
}) {
  const supabase = createAdminClient();
  const batchId = searchParams.batchId ? Number(searchParams.batchId) : null;

  // Batch picker source (always loaded so the scope selector is available).
  const [{ data: batches }, { data: colleges }] = await Promise.all([
    supabase.from("batches").select("id, collegeId, batchName").eq("deleteStatus", 0).eq("isActive", 1),
    supabase.from("college").select("id, collegeName").eq("deleteStatus", 0),
  ]);
  const collegeName = new Map((colleges ?? []).map((c) => [c.id, c.collegeName]));
  const batchOptions = (batches ?? []).map((b) => ({
    id: b.id,
    label: `${b.batchName} — ${collegeName.get(b.collegeId) ?? "—"}`,
  }));

  if (!batchId) {
    return (
      <div>
        <PageHeader title="Sessions" description="Pick a batch to manage its sessions." />
        <BatchScopePicker basePath="/admin/sessions" batches={batchOptions} />
      </div>
    );
  }

  const [{ data: sessions }, { data: trainers }] = await Promise.all([
    supabase
      .from("sessiondetails")
      .select("id, batchId, sessionName, date, time, type, remarks, venueORlink, trainerId, attendenceCode, cancelStatus")
      .eq("batchId", batchId)
      .eq("deleteStatus", 0)
      .eq("isActive", 1)
      .order("date", { ascending: false }),
    supabase.from("trainersinfo").select("id, trainerName"),
  ]);
  const trainerName = new Map((trainers ?? []).map((t) => [t.id, t.trainerName]));
  const rows: SessionRow[] = (sessions ?? []).map((s) => ({
    ...s,
    trainerName: trainerName.get(s.trainerId) ?? "—",
  }));
  const currentBatch = batchOptions.find((b) => b.id === batchId)?.label ?? "";

  return (
    <div>
      <PageHeader
        title="Sessions"
        description={currentBatch}
        action={{ label: "Add Session", href: `/admin/sessions/new?batchId=${batchId}` }}
      />
      <div className="mb-4">
        <Link href="/admin/sessions" className="text-sm text-brand-600 hover:underline">
          ← Change batch
        </Link>
      </div>
      <SessionsTable sessions={rows} />
    </div>
  );
}
