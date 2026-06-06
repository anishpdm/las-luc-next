import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/notifications — send a notification to a batch.
 * Ported from `notifications.controller.js#createNotifications` + model#create:
 *   - validates batchId/message/sendby/title
 *   - parent batch must be active; inserts the notification row
 * The Firebase push fan-out to each student in the batch is deferred (TODO).
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Error", "Invalid token");
  }

  const body = await req.json();
  const sendBy = profile.role === "admin" ? 0 : profile.ref_id ?? 0;
  const { batchId, message, title } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(batchId).isValid) errors.batchId = "Please enter the batchId";
  if (V.isEmpty(message).isValid) errors.message = "Please enter the message";
  if (V.isEmpty(title).isValid) errors.title = "Please enter the title";
  if (!V.isValidTitle(title).isValid) errors.title = "Please enter a valid title";
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: batch } = await supabase
    .from("batches").select("id").eq("id", batchId).eq("deleteStatus", 0).eq("isActive", 1).maybeSingle();
  if (!batch) return fail("Error", "Batch not found or inactive.");

  const { error } = await supabase
    .from("notifications")
    .insert({ batchId, message, sendBy, title });
  if (error) return fail("Error", error.message);

  // TODO(notify): Firebase push to every student in the batch.
  await logAdminStaff(sendBy, profile.role === "admin" ? "Admin Sent Notification" : "Admin Staff Sent Notification");
  return ok(undefined, { message: "Notification sent successfully" });
}
