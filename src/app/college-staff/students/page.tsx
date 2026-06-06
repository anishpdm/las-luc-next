import { createAdminClient } from "@/lib/supabase/admin";
import { getCollegeStaffContext } from "@/lib/college-staff";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";

export const dynamic = "force-dynamic";

/** College Staff → Students. Read-only roster of verified, active students. */
export default async function CollegeStaffStudents() {
  const ctx = await getCollegeStaffContext();
  const supabase = createAdminClient();

  const { data: students } = await supabase
    .from("student")
    .select("id, batchId, membership_no, studName, studDept, course, rollNo, studEmail, studPhNo, validity")
    .eq("collegeId", ctx.collegeId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .eq("isVerified", 1)
    .order("membership_no");

  const batchIds = [...new Set((students ?? []).map((s) => s.batchId))];
  const { data: batches } = batchIds.length
    ? await supabase.from("batches").select("id, batchName").in("id", batchIds)
    : { data: [] };
  const batchName = new Map((batches ?? []).map((b) => [b.id, b.batchName]));
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString() : "—");

  const rows = (students ?? []).map((s) => ({
    name: s.studName,
    membership: s.membership_no,
    batch: batchName.get(s.batchId) ?? "—",
    dept: `${s.studDept} · ${s.course}`,
    email: s.studEmail,
    phone: s.studPhNo,
    validity: fmt(s.validity),
  }));

  return (
    <div>
      <PageHeader title="Students" description={`Verified students at ${ctx.collegeName}.`} />
      <DataTable
        rows={rows}
        searchKeys={["name", "membership", "batch", "dept", "email"]}
        emptyText="No verified students yet."
        columns={[
          { key: "name", header: "Name" },
          { key: "membership", header: "Membership" },
          { key: "batch", header: "Batch" },
          { key: "dept", header: "Department" },
          { key: "email", header: "Email" },
          { key: "validity", header: "Validity" },
        ]}
      />
    </div>
  );
}
