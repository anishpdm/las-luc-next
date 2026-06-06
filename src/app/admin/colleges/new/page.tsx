import { PageHeader } from "@/components/ui/PageHeader";
import { CollegeForm } from "@/components/admin/CollegeForm";

export default function NewCollegePage() {
  return (
    <div>
      <PageHeader title="Add College" description="Register a new partner college." />
      <CollegeForm />
    </div>
  );
}
