import { PageHeader } from "@/components/ui/PageHeader";
import { AdminStaffForm } from "@/components/admin/AdminStaffForm";

export default function NewAdminStaffPage() {
  return (
    <div>
      <PageHeader title="Add Admin Staff" description="Create a new admin-staff account." />
      <AdminStaffForm />
    </div>
  );
}
