import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { CollegeStaffForm } from "@/components/admin/CollegeStaffForm";

export const dynamic = "force-dynamic";

export default async function EditCollegeStaffPage({ params }: { params: { id: string } }) {
  const supabase = createAdminClient();
  const [{ data: staff }, { data: colleges }] = await Promise.all([
    supabase
      .from("college_staff")
      .select("id, collegeId, collegeStaffName, email, phNo, aadharNo, clgStaffAddress, department, profilePic")
      .eq("id", Number(params.id))
      .single(),
    supabase.from("college").select("id, collegeName").eq("deleteStatus", 0).order("collegeName"),
  ]);

  if (!staff) notFound();

  return (
    <div>
      <PageHeader title="Edit College Staff" description={`Update ${staff.collegeStaffName}.`} />
      <CollegeStaffForm
        colleges={colleges ?? []}
        initial={{
          id: staff.id,
          collegeId: String(staff.collegeId),
          collegeStaffName: staff.collegeStaffName ?? "",
          email: staff.email ?? "",
          phNo: staff.phNo ?? "",
          aadharNo: staff.aadharNo ?? "",
          clgStaffAddress: staff.clgStaffAddress ?? "",
          department: staff.department ?? "",
          password: "",
          profilePic: staff.profilePic ?? "",
        }}
      />
    </div>
  );
}
