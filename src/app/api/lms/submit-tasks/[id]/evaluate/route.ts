import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";

/**
 * POST /api/lms/submit-tasks/:id/evaluate  body: { evaluatorRemarks, score }
 * Ported from `submit_task.controller.js#evaluateTask` / `updateTaskScore`
 * (+ submit_task.model.js):
 *   - score required and >= 0
 *   - if not yet evaluated → sets isEvaluated=1, evalDate=today (first eval)
 *   - if already evaluated → re-scores (keeps isEvaluated=1, updates evalDate)
 * admStaffId is taken from the logged-in profile (0 for admin).
 */
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized access!!");
  }

  const id = Number(params.id);
  const { evaluatorRemarks = null, score } = await req.json();
  const admStaffId = profile.role === "admin" ? 0 : profile.ref_id ?? 0;

  if (score === undefined || score === null || score === "") {
    return validationFailed({ score: "Score cannot be empty" });
  }
  if (Number(score) < 0) {
    return validationFailed({ score: "Score cannot be less than 0" });
  }

  const supabase = createAdminClient();
  const { data: submission } = await supabase
    .from("submit_task").select("id, isEvaluated").eq("id", id).maybeSingle();
  if (!submission) return fail("Submission not found.");

  const { error } = await supabase
    .from("submit_task")
    .update({
      evaluatorRemarks,
      score: Number(score),
      admStaffId,
      isEvaluated: 1,
      evalDate: new Date().toISOString().slice(0, 10),
    })
    .eq("id", id);
  if (error) return fail(error.message);

  // TODO(notify): Firebase push to the student that their task was evaluated.
  await logAdminStaff(admStaffId, submission.isEvaluated === 1 ? "Re-scored Task" : "Evaluated Task");
  return ok(undefined, { status: submission.isEvaluated === 1 ? "Score updated successfully" : "Task evaluated successfully" });
}
