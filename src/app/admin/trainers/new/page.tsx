import { PageHeader } from "@/components/ui/PageHeader";
import { TrainerForm } from "@/components/admin/TrainerForm";

export default function NewTrainerPage() {
  return (
    <div>
      <PageHeader title="Add Trainer" description="Register a new trainer." />
      <TrainerForm />
    </div>
  );
}
