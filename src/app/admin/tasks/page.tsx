import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { ScopePicker } from "@/components/admin/ScopePicker";
import { TasksTable, type TaskRow } from "@/components/admin/TasksTable";

export const dynamic = "force-dynamic";

export default async function TasksPage({
  searchParams,
}: {
  searchParams: { sessionId?: string };
}) {
  const supabase = createAdminClient();
  const sessionId = searchParams.sessionId ? Number(searchParams.sessionId) : null;

  // Build the session picker (label: "batch — session").
  const [{ data: sessions }, { data: batches }] = await Promise.all([
    supabase
      .from("sessiondetails")
      .select("id, batchId, sessionName")
      .eq("deleteStatus", 0)
      .eq("isActive", 1)
      .eq("cancelStatus", 0)
      .order("id", { ascending: false }),
    supabase.from("batches").select("id, batchName").eq("deleteStatus", 0).eq("isActive", 1),
  ]);
  const batchName = new Map((batches ?? []).map((b) => [b.id, b.batchName]));
  const sessionOptions = (sessions ?? []).map((s) => ({
    id: s.id,
    label: `${batchName.get(s.batchId) ?? "—"} — ${s.sessionName}`,
  }));

  if (!sessionId) {
    return (
      <div>
        <PageHeader title="Tasks" description="Pick a session to manage its tasks." />
        <ScopePicker
          basePath="/admin/tasks"
          param="sessionId"
          label="Select Session"
          placeholder="Choose a session…"
          options={sessionOptions}
        />
      </div>
    );
  }

  const currentSession = sessions?.find((s) => s.id === sessionId);
  const batchId = currentSession?.batchId ?? 0;

  const { data: tasks } = await supabase
    .from("task")
    .select("id, batchId, sessionId, taskTitle, taskDesc, taskType, totalScore, dueDate, taskFileUpload")
    .eq("sessionId", sessionId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .order("dueDate", { ascending: false });

  return (
    <div>
      <PageHeader
        title="Tasks"
        description={sessionOptions.find((s) => s.id === sessionId)?.label}
        action={{ label: "Add Task", href: `/admin/tasks/new?sessionId=${sessionId}&batchId=${batchId}` }}
      />
      <div className="mb-4">
        <Link href="/admin/tasks" className="text-sm text-brand-600 hover:underline">
          ← Change session
        </Link>
      </div>
      <TasksTable tasks={(tasks as TaskRow[]) ?? []} />
    </div>
  );
}
