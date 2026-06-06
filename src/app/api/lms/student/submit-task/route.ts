import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logStudent } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/student/submit-task  body: { taskId, gitLink, remarks }
 * Ported from `student.controller.js#taskSubmissionByStudent` + model:
 *   - validates gitLink (GitHub URL) + remarks
 *   - student must be active/verified/paid/email-verified
 *   - task must be active; one submission per (student, task)
 *   - late submissions record lateSubDate
 * studId is taken from the authenticated profile.
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || profile.role !== "student") return fail("Unauthorized User!!");

  const { taskId, gitLink, remarks } = await req.json();
  const studId = profile.ref_id!;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(gitLink).isValid) errors.gitLink = V.isEmpty(gitLink).message;
  if (!V.isValidGitLink(gitLink).isValid) errors.gitLink = V.isValidGitLink(gitLink).message;
  if (V.isEmpty(remarks).isValid) errors.Remarks = V.isEmpty(remarks).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: student } = await supabase
    .from("student").select("id")
    .eq("id", studId).eq("isActive", 1).eq("deleteStatus", 0)
    .eq("emailVerified", 1).eq("isPaid", 1).eq("isVerified", 1).maybeSingle();
  if (!student) return fail("Invalid student details!");

  const { data: task } = await supabase
    .from("task").select("id, dueDate").eq("id", taskId).eq("deleteStatus", 0).eq("isActive", 1).maybeSingle();
  if (!task) return fail("Task not found or inactive.");

  const { data: existing } = await supabase
    .from("submit_task").select("id").eq("studId", studId).eq("taskId", taskId).maybeSingle();
  if (existing) return fail("Task already submitted by the student.");

  const today = new Date().toISOString().slice(0, 10);
  const isLate = task.dueDate ? today > task.dueDate : false;

  const { data, error } = await supabase
    .from("submit_task")
    .insert({ taskId, studId, gitLink, remarks, lateSubDate: isLate ? today : null })
    .select()
    .single();
  if (error) return fail(error.message);

  await logStudent(studId, "Task submitted");
  return ok(data);
}
