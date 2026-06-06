import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole } from "@/lib/auth";
import { PageHeader } from "@/components/ui/PageHeader";
import { ScopePicker } from "@/components/admin/ScopePicker";
import { EvaluateTable, type Submission } from "@/components/admin-staff/EvaluateTable";

export const dynamic = "force-dynamic";

/**
 * Admin Staff → Evaluate Tasks. Pick a task, then evaluate its submissions.
 * Mirrors `adminStaff.model.js#viewSubmittedTask`: only verified/active/valid
 * students, and submissions that are unevaluated OR evaluated within 30 days.
 */
export default async function EvaluatePage({ searchParams }: { searchParams: { taskId?: string } }) {
  await requireRole("admin_staff");
  const supabase = createAdminClient();
  const taskId = searchParams.taskId ? Number(searchParams.taskId) : null;

  const { data: tasks } = await supabase
    .from("task").select("id, sessionId, batchId, taskTitle, totalScore")
    .eq("deleteStatus", 0).eq("isActive", 1).order("id", { ascending: false });

  const sessionIds = [...new Set((tasks ?? []).map((t) => t.sessionId))];
  const batchIds = [...new Set((tasks ?? []).map((t) => t.batchId))];
  const [{ data: sessions }, { data: batches }] = await Promise.all([
    sessionIds.length ? supabase.from("sessiondetails").select("id, sessionName").in("id", sessionIds) : Promise.resolve({ data: [] }),
    batchIds.length ? supabase.from("batches").select("id, batchName").in("id", batchIds) : Promise.resolve({ data: [] }),
  ]);
  const sName = new Map((sessions ?? []).map((s) => [s.id, s.sessionName]));
  const bName = new Map((batches ?? []).map((b) => [b.id, b.batchName]));
  const taskOptions = (tasks ?? []).map((t) => ({
    id: t.id,
    label: `${bName.get(t.batchId) ?? "—"} · ${sName.get(t.sessionId) ?? "—"} · ${t.taskTitle}`,
  }));

  if (!taskId) {
    return (
      <div>
        <PageHeader title="Evaluate Tasks" description="Pick a task to evaluate its submissions." />
        <ScopePicker basePath="/admin-staff/evaluate" param="taskId" label="Select Task" placeholder="Choose a task…" options={taskOptions} />
      </div>
    );
  }

  const task = (tasks ?? []).find((t) => t.id === taskId);
  const { data: subs } = await supabase
    .from("submit_task")
    .select("id, studId, gitLink, remarks, subDate, evalDate, score, evaluatorRemarks, isEvaluated")
    .eq("taskId", taskId);

  const studIds = [...new Set((subs ?? []).map((s) => s.studId))];
  const { data: students } = studIds.length
    ? await supabase.from("student").select("id, studName, membership_no, isVerified, isActive, deleteStatus, validity").in("id", studIds)
    : { data: [] };
  const studentById = new Map((students ?? []).map((s) => [s.id, s]));

  const today = new Date();
  const within30 = (d: string | null) => {
    if (!d) return false;
    const diff = (today.getTime() - new Date(d).getTime()) / 86400000;
    return diff <= 30;
  };

  const rows: Submission[] = (subs ?? [])
    .map((s) => {
      const stu = studentById.get(s.studId);
      if (!stu || stu.deleteStatus !== 0 || stu.isActive !== 1 || stu.isVerified !== 1) return null;
      if (!stu.validity || new Date(stu.validity) <= today) return null;
      if (!(s.isEvaluated === 0 || (s.isEvaluated === 1 && within30(s.evalDate)))) return null;
      return {
        id: s.id,
        studName: stu.studName,
        membershipNo: stu.membership_no,
        gitLink: s.gitLink,
        remarks: s.remarks,
        subDate: s.subDate as string,
        score: s.score,
        evaluatorRemarks: s.evaluatorRemarks,
        isEvaluated: s.isEvaluated,
      } as Submission;
    })
    .filter(Boolean) as Submission[];

  return (
    <div>
      <PageHeader
        title="Evaluate Tasks"
        description={`${taskOptions.find((t) => t.id === taskId)?.label} · Max ${task?.totalScore ?? "?"}`}
      />
      <div className="mb-4">
        <Link href="/admin-staff/evaluate" className="text-sm text-brand-600 hover:underline">← Change task</Link>
      </div>
      <EvaluateTable submissions={rows} maxScore={Number(task?.totalScore ?? 0)} />
    </div>
  );
}
