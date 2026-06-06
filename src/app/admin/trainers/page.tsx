import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { TrainersTable, type Trainer } from "@/components/admin/TrainersTable";

export const dynamic = "force-dynamic";

export default async function TrainersPage() {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("trainersinfo")
    .select("id, trainerName, email, phoneNumber, about, profilePicture")
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .order("id", { ascending: false });

  return (
    <div>
      <PageHeader
        title="Trainers"
        description="Manage trainers who deliver sessions."
        action={{ label: "Add Trainer", href: "/admin/trainers/new" }}
      />
      <TrainersTable trainers={(data as Trainer[]) ?? []} />
    </div>
  );
}
