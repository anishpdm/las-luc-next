import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentContext } from "@/lib/student";
import { PageHeader } from "@/components/ui/PageHeader";
import { StudentTasksTable, type StudentTask } from "@/components/student/StudentTasksTable";

export const dynamic = "force-dynamic";

export default async function StudentTasks() {
  const ctx = await getStudentContext();
  const supabase = createAdminClient();
  const s = ctx.student;

  const [{ data: tasks }, { data: subs }] = await Promise.all([
    supabase.from("task")
      .select("id, sessionId, taskTitle, taskDesc, taskType, totalScore, dueDate, taskFileUpload")
      .eq("batchId", s.batchId).eq("deleteStatus", 0).eq("isActive", 1)
      .order("dueDate", { ascending: false }),
    supabase.from("submit_task")
      .select("taskId, gitLink, score, isEvaluated, evaluatorRemarks").eq("studId", s.id),
  ]);

  const subByTask = new Map((subs ?? []).map((x) => [x.taskId, x]));
  const rows: StudentTask[] = (tasks ?? []).map((t) => {
    const sub = subByTask.get(t.id);
    return {
      id: t.id,
      taskTitle: t.taskTitle,
      taskDesc: t.taskDesc,
      taskType: t.taskType,
      totalScore: t.totalScore,
      dueDate: t.dueDate,
      taskFileUpload: t.taskFileUpload,
      submitted: !!sub,
      gitLink: sub?.gitLink ?? null,
      score: sub?.score ?? null,
      isEvaluated: sub?.isEvaluated ?? 0,
      evaluatorRemarks: sub?.evaluatorRemarks ?? null,
    };
  });

  return (
    <div>
      <PageHeader title="Tasks" description={`Tasks for ${ctx.batchName}. Submit a GitHub link before the due date.`} />
      <StudentTasksTable tasks={rows} canSubmit={s.isVerified === 1 && s.isPaid === 1} />
    </div>
  );
}
