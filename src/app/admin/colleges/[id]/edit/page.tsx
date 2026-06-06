import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { CollegeForm } from "@/components/admin/CollegeForm";

export const dynamic = "force-dynamic";

export default async function EditCollegePage({ params }: { params: { id: string } }) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("college")
    .select("id, collegeName, collegeCode, collegeAddress, email, collegeMobileNumber, collegePhNo, website")
    .eq("id", Number(params.id))
    .single();

  if (!data) notFound();

  return (
    <div>
      <PageHeader title="Edit College" description={`Update details for ${data.collegeName}.`} />
      <CollegeForm
        initial={{
          id: data.id,
          collegeName: data.collegeName ?? "",
          collegeCode: data.collegeCode ?? "",
          collegeAddress: data.collegeAddress ?? "",
          email: data.email ?? "",
          collegeMobileNumber: data.collegeMobileNumber ?? "",
          collegePhNo: data.collegePhNo ?? "",
          website: data.website ?? "",
        }}
      />
    </div>
  );
}
