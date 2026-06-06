import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { TaskForm } from "@/components/admin/TaskForm";

export const dynamic = "force-dynamic";

export default async function EditTaskPage({ params }: { params: { id: string } }) {
  const supabase = createAdminClient();
  const { data: task } = await supabase
    .from("task")
    .select("id, batchId, sessionId, taskTitle, taskDesc, taskType, totalScore, dueDate, taskFileUpload")
    .eq("id", Number(params.id))
    .single();

  if (!task) notFound();

  return (
    <div>
      <PageHeader title="Edit Task" description={`Update ${task.taskTitle}.`} />
      <TaskForm
        sessionId={task.sessionId}
        batchId={task.batchId}
        initial={{
          id: task.id,
          batchId: String(task.batchId),
          sessionId: String(task.sessionId),
          taskTitle: task.taskTitle ?? "",
          taskDesc: task.taskDesc ?? "",
          taskType: task.taskType ?? "Assignment",
          totalScore: String(task.totalScore ?? ""),
          dueDate: task.dueDate ?? "",
          taskFileUpload: task.taskFileUpload ?? "",
        }}
      />
    </div>
  );
}
