import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { CollegeStaffForm } from "@/components/admin/CollegeStaffForm";

export const dynamic = "force-dynamic";

export default async function NewCollegeStaffPage() {
  const supabase = createAdminClient();
  const { data: colleges } = await supabase
    .from("college")
    .select("id, collegeName")
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .order("collegeName");

  return (
    <div>
      <PageHeader title="Add College Staff" description="Create a new college-staff account." />
      <CollegeStaffForm colleges={colleges ?? []} />
    </div>
  );
}
