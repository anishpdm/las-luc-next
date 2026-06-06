import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * PATCH /api/lms/tasks/:id — update a task.
 * Ported from `task.controller.js#taskUpdate` + `task.model.js#updateTask`:
 *   - same validation as create (minus sessionId)
 *   - parent batch active; taskTitle unique within batch excluding this row
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const id = Number(params.id);
  const body = await req.json();
  const { batchId, taskTitle, taskDesc, taskType, totalScore, dueDate, taskFileUpload } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(batchId).isValid) errors.batchId = V.isEmpty(batchId).message;
  if (!V.isValidAmount(batchId).isValid) errors.batchId = V.isValidAmount(batchId).message;
  if (V.isEmpty(taskTitle).isValid) errors.taskTitle = V.isEmpty(taskTitle).message;
  if (V.isEmpty(taskDesc).isValid) errors.taskDesc = V.isEmpty(taskDesc).message;
  if (V.isEmpty(taskType).isValid) errors.taskType = V.isEmpty(taskType).message;
  if (V.isEmpty(totalScore).isValid) errors.totalScore = V.isEmpty(totalScore).message;
  if (!V.isValidAmount(totalScore).isValid) errors.totalScore = V.isValidAmount(totalScore).message;
  if (!V.isValidDate(dueDate).isValid) errors.dueDate = V.isValidDate(dueDate).message;
  else if (!V.isDateGreaterThanToday(dueDate).isValid)
    errors.dueDate = V.isDateGreaterThanToday(dueDate).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: batch } = await supabase
    .from("batches")
    .select("id")
    .eq("id", batchId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .maybeSingle();
  if (!batch) return fail("Batch does not exist or is inactive/deleted.");

  const { count } = await supabase
    .from("task")
    .select("id", { count: "exact", head: true })
    .eq("batchId", batchId)
    .neq("id", id)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .ilike("taskTitle", taskTitle);
  if ((count ?? 0) > 0) return fail("Task title already exists for this batch.");

  const update: Record<string, unknown> = {
    batchId,
    taskTitle,
    taskDesc,
    taskType,
    totalScore,
    dueDate,
    updatedDate: new Date().toISOString().slice(0, 10),
    updateStatus: 1,
  };
  if (taskFileUpload) update.taskFileUpload = taskFileUpload;

  const { data, error } = await supabase
    .from("task")
    .update(update)
    .eq("id", id)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .select()
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("Task with provided Id is not found.");

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Updated Task");
  return ok(data, { status: "Task Updated" });
}

/** DELETE /api/lms/tasks/:id — soft delete (isActive=0, deleteStatus=1). */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return fail("Unauthorized User!!");

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("task")
    .update({ isActive: 0, deleteStatus: 1 })
    .eq("id", Number(params.id))
    .eq("isActive", 1)
    .eq("deleteStatus", 0)
    .select("id")
    .single();

  if (error) return fail("Error Deleting Task.");
  if (!data) return fail("Task Not Found.");

  await logAdminStaff(0, "Admin Deleted Task");
  return ok(undefined, { status: "Task Deleted." });
}
