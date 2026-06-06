import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { AdminStaffForm } from "@/components/admin/AdminStaffForm";

export const dynamic = "force-dynamic";

export default async function EditAdminStaffPage({ params }: { params: { id: string } }) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("admin_staff")
    .select("id, AdStaffName, PhNo, Address, AadharNo, Email")
    .eq("id", Number(params.id))
    .single();

  if (!data) notFound();

  return (
    <div>
      <PageHeader title="Edit Admin Staff" description={`Update ${data.AdStaffName}.`} />
      <AdminStaffForm
        initial={{
          id: data.id,
          AdStaffName: data.AdStaffName ?? "",
          PhNo: data.PhNo ?? "",
          Address: data.Address ?? "",
          AadharNo: data.AadharNo ?? "",
          Email: data.Email ?? "",
          Password: "",
        }}
      />
    </div>
  );
}
