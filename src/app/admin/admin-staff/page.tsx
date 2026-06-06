import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { StaffTable, type Staff } from "@/components/admin/StaffTable";

export const dynamic = "force-dynamic";

export default async function AdminStaffPage() {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("admin_staff")
    .select("id, AdStaffName, PhNo, Address, AadharNo, Email")
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .order("id", { ascending: false });

  const rows: Staff[] = (data ?? []).map((s) => ({
    id: s.id,
    name: s.AdStaffName,
    phone: s.PhNo,
    email: s.Email,
    subtitle: `Aadhar ${s.AadharNo}`,
  }));

  return (
    <div>
      <PageHeader
        title="Admin Staff"
        description="Internal staff who manage materials and evaluate tasks."
        action={{ label: "Add Admin Staff", href: "/admin/admin-staff/new" }}
      />
      <StaffTable staff={rows} apiBase="/api/lms/admin-staff" editBase="/admin/admin-staff" deletedStatus="Admin Staff Deleted." />
    </div>
  );
}
