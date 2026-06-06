import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { CollegesTable, type College } from "@/components/admin/CollegesTable";

export const dynamic = "force-dynamic";

export default async function CollegesPage() {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("college")
    .select("id, collegeName, collegeCode, email, collegeMobileNumber, collegeAddress, website, collegePhNo, isActive, registrationStatus")
    .eq("deleteStatus", 0)
    .order("id", { ascending: false });

  return (
    <div>
      <PageHeader
        title="Colleges"
        description="Manage partner colleges on the platform."
        action={{ label: "Add College", href: "/admin/colleges/new" }}
      />
      <CollegesTable colleges={(data as College[]) ?? []} />
    </div>
  );
}
