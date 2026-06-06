import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * PATCH /api/lms/sessions/:id — update a session.
 * Ported from `session.controller.js#sessionUpdate` (same validation set;
 * reschedule notifications are deferred as TODO).
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const body = await req.json();
  const { sessionName, date, time, type, remarks = null, venueORlink, trainerId } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(sessionName).isValid) errors.sessionName = V.isEmpty(sessionName).message;
  if (V.isEmpty(date).isValid) errors.date = V.isEmpty(date).message;
  if (!V.isValidDate(date).isValid) errors.date = V.isValidDate(date).message;
  if (!V.isDateGreaterThanOrEqualToToday(date).isValid)
    errors.date = V.isDateGreaterThanOrEqualToToday(date).message;
  if (V.isEmpty(time).isValid) errors.time = V.isEmpty(time).message;
  if (!V.isValidTime(time).isValid) errors.time = V.isValidTime(time).message;
  if (!V.isTimeGreaterThanOrEqualToCurrentIfToday(date, time).isValid)
    errors.time = V.isTimeGreaterThanOrEqualToCurrentIfToday(date, time).message;
  if (V.isEmpty(type).isValid) errors.type = V.isEmpty(type).message;
  if (V.isEmpty(venueORlink).isValid) errors.venueORlink = V.isEmpty(venueORlink).message;
  if (V.isEmpty(trainerId).isValid) errors.trainerId = V.isEmpty(trainerId).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("sessiondetails")
    .update({
      sessionName,
      date,
      time,
      type,
      remarks,
      venueORlink,
      trainerId,
      updatedDate: new Date().toISOString().slice(0, 10),
    })
    .eq("id", Number(params.id))
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .select()
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("Session with provided Id is not found.");

  // TODO(notify): reschedule emails / WhatsApp when date/time/venue/trainer change.
  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Updated Session");
  return ok(data, { status: "Session Updated" });
}

/**
 * DELETE /api/lms/sessions/:id — soft delete (isActive=0, deleteStatus=1).
 */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return fail("Unauthorized User!!");

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("sessiondetails")
    .update({ isActive: 0, deleteStatus: 1 })
    .eq("id", Number(params.id))
    .eq("isActive", 1)
    .eq("deleteStatus", 0)
    .select("id")
    .single();

  if (error) return fail("Error Deleting Session.");
  if (!data) return fail("Session Not Found.");

  await logAdminStaff(0, "Admin Deleted Session");
  return ok(undefined, { status: "Session Deleted." });
}
