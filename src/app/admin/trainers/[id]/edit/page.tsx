import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { TrainerForm } from "@/components/admin/TrainerForm";

export const dynamic = "force-dynamic";

export default async function EditTrainerPage({ params }: { params: { id: string } }) {
  const supabase = createAdminClient();
  const { data: trainer } = await supabase
    .from("trainersinfo")
    .select("id, trainerName, email, phoneNumber, about, profilePicture")
    .eq("id", Number(params.id))
    .single();

  if (!trainer) notFound();

  return (
    <div>
      <PageHeader title="Edit Trainer" description={`Update ${trainer.trainerName}.`} />
      <TrainerForm
        initial={{
          id: trainer.id,
          trainerName: trainer.trainerName ?? "",
          email: trainer.email ?? "",
          phoneNumber: trainer.phoneNumber ?? "",
          about: trainer.about ?? "",
          password: "",
          profilePicture: trainer.profilePicture ?? "",
        }}
      />
    </div>
  );
}
