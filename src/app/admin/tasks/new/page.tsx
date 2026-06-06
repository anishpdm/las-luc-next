import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui/PageHeader";
import { TaskForm } from "@/components/admin/TaskForm";

export const dynamic = "force-dynamic";

export default function NewTaskPage({
  searchParams,
}: {
  searchParams: { sessionId?: string; batchId?: string };
}) {
  if (!searchParams.sessionId || !searchParams.batchId) redirect("/admin/tasks");

  return (
    <div>
      <PageHeader title="Add Task" description="Create a new task for this session." />
      <TaskForm sessionId={Number(searchParams.sessionId)} batchId={Number(searchParams.batchId)} />
    </div>
  );
}
