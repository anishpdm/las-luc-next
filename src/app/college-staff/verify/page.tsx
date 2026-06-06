import { createAdminClient } from "@/lib/supabase/admin";
import { getCollegeStaffContext } from "@/lib/college-staff";
import { PageHeader } from "@/components/ui/PageHeader";
import { VerifyStudentsTable, type PendingStudent } from "@/components/college-staff/VerifyStudentsTable";

export const dynamic = "force-dynamic";

/**
 * College Staff → Verify Students. Lists students who confirmed their email
 * but are not yet verified (mirrors `clgStaff.model.js#viewUnverifiedStudents`).
 */
export default async function VerifyStudentsPage() {
  const ctx = await getCollegeStaffContext();
  const supabase = createAdminClient();

  const { data: students } = await supabase
    .from("student")
    .select("id, batchId, studName, studDept, course, admNo, rollNo, studEmail, studPhNo, membership_no")
    .eq("collegeId", ctx.collegeId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .eq("emailVerified", 1)
    .eq("isVerified", 0)
    .order("addedDate", { ascending: false });

  const batchIds = [...new Set((students ?? []).map((s) => s.batchId))];
  const { data: batches } = batchIds.length
    ? await supabase.from("batches").select("id, batchName").in("id", batchIds)
    : { data: [] };
  const batchName = new Map((batches ?? []).map((b) => [b.id, b.batchName]));

  const rows: PendingStudent[] = (students ?? []).map((s) => ({
    id: s.id,
    studName: s.studName,
    batchName: batchName.get(s.batchId) ?? "—",
    studDept: s.studDept,
    course: s.course,
    rollNo: s.rollNo,
    studEmail: s.studEmail,
    studPhNo: s.studPhNo,
  }));

  return (
    <div>
      <PageHeader title="Verify Students" description="Approve students who have confirmed their email." />
      <VerifyStudentsTable students={rows} />
    </div>
  );
}
