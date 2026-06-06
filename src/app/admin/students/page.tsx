import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { ScopePicker } from "@/components/admin/ScopePicker";
import { StudentsTable, type StudentRow } from "@/components/admin/StudentsTable";

export const dynamic = "force-dynamic";

/**
 * Admin → Students. Batch-scoped roster, mirroring the legacy
 * `viewAllStudentByAdmin` query: verified, paid, active students with a valid
 * (future) validity date, annotated with community-manager status.
 */
export default async function StudentsPage({
  searchParams,
}: {
  searchParams: { batchId?: string };
}) {
  const supabase = createAdminClient();
  const batchId = searchParams.batchId ? Number(searchParams.batchId) : null;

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
        <PageHeader title="Students" description="Pick a batch to view its enrolled students." />
        <ScopePicker basePath="/admin/students" param="batchId" label="Select Batch" placeholder="Choose a batch…" options={batchOptions} />
      </div>
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const [{ data: students }, { data: cms }] = await Promise.all([
    supabase
      .from("student")
      .select("id, batchId, membership_no, studName, admNo, rollNo, studDept, course, studEmail, studPhNo, validity")
      .eq("batchId", batchId)
      .eq("isPaid", 1)
      .eq("isVerified", 1)
      .eq("emailVerified", 1)
      .eq("isActive", 1)
      .eq("deleteStatus", 0)
      .gt("validity", today)
      .order("membership_no"),
    supabase
      .from("communitymanagers")
      .select("id, studentId")
      .eq("batchId", batchId)
      .eq("deleteStatus", 0)
      .eq("isActive", 1),
  ]);

  const cmByStudent = new Map((cms ?? []).map((c) => [c.studentId, c.id]));
  const rows: StudentRow[] = (students ?? []).map((s) => ({
    ...s,
    batchId,
    commManagerId: cmByStudent.get(s.id) ?? null,
  }));

  return (
    <div>
      <PageHeader
        title="Students"
        description={batchOptions.find((b) => b.id === batchId)?.label}
      />
      <div className="mb-4">
        <Link href="/admin/students" className="text-sm text-brand-600 hover:underline">
          ← Change batch
        </Link>
      </div>
      <StudentsTable students={rows} batchId={batchId} />
    </div>
  );
}
