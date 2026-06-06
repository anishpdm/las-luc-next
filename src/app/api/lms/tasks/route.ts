import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/tasks — create a task.
 * Ported from `task.controller.js#createTask` + `task.model.js#createTask`:
 *   - validates batchId/sessionId/taskTitle/taskDesc/taskType/totalScore/dueDate
 *   - parent batch must be active; taskTitle must be unique within the batch
 *   - taskFileUpload is optional (file storage handled separately; see README)
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const body = await req.json();
  const { batchId, sessionId, taskTitle, taskDesc, taskType, totalScore, dueDate, taskFileUpload = null } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(batchId).isValid) errors.batchId = V.isEmpty(batchId).message;
  if (!V.isValidAmount(batchId).isValid) errors.batchId = V.isValidAmount(batchId).message;
  if (V.isEmpty(sessionId).isValid) errors.sessionId = V.isEmpty(sessionId).message;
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
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .ilike("taskTitle", taskTitle);
  if ((count ?? 0) > 0) return fail("Task title already exists for this batch.");

  const { data, error } = await supabase
    .from("task")
    .insert({ batchId, sessionId, taskTitle, taskDesc, taskType, totalScore, dueDate, taskFileUpload })
    .select()
    .single();
  if (error) return fail(error.message);

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Created Task");
  return ok(data);
}
