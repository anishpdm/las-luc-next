import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { StaffTable, type Staff } from "@/components/admin/StaffTable";

export const dynamic = "force-dynamic";

export default async function CollegeStaffPage() {
  const supabase = createAdminClient();
  const [{ data: staff }, { data: colleges }] = await Promise.all([
    supabase
      .from("college_staff")
      .select("id, collegeId, collegeStaffName, email, phNo, department")
      .eq("deleteStatus", 0)
      .eq("isActive", 1)
      .order("id", { ascending: false }),
    supabase.from("college").select("id, collegeName").eq("deleteStatus", 0),
  ]);

  const collegeName = new Map((colleges ?? []).map((c) => [c.id, c.collegeName]));
  const rows: Staff[] = (staff ?? []).map((s) => ({
    id: s.id,
    name: s.collegeStaffName,
    phone: s.phNo,
    email: s.email,
    subtitle: `${collegeName.get(s.collegeId) ?? "—"} · ${s.department}`,
  }));

  return (
    <div>
      <PageHeader
        title="College Staff"
        description="Staff who manage their college's batches, attendance and students."
        action={{ label: "Add College Staff", href: "/admin/college-staff/new" }}
      />
      <StaffTable staff={rows} apiBase="/api/lms/college-staff" editBase="/admin/college-staff" deletedStatus="College Staff Deleted." />
    </div>
  );
}
