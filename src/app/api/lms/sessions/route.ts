import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/sessions — create a session.
 * Ported from `session.controller.js#createSession` + `session.model.js#createSession`:
 *   - validates name/date/time/type/venueORlink/trainerId
 *   - session name must be unique (active), batch + trainer must be active
 *   - generates a unique attendance code "LUC<collegeCode><6-digit>"
 *   - creates an attendance row for every student in the batch
 *
 * Side effects from the legacy app (Firebase push, WhatsApp, email to each
 * student) are marked TODO and intentionally deferred — they don't affect the
 * core data model.
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const body = await req.json();
  const { batchId, sessionName, date, time, type, remarks = null, venueORlink, trainerId } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(batchId).isValid) errors.batchId = V.isEmpty(batchId).message;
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

  // Session name unique (active).
  const { count: nameCount } = await supabase
    .from("sessiondetails")
    .select("id", { count: "exact", head: true })
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .ilike("sessionName", sessionName);
  if ((nameCount ?? 0) > 0) return fail("Session Name already exists");

  // Batch must be active, and resolve its college code for the attendance code.
  const { data: batch } = await supabase
    .from("batches")
    .select("id, collegeId")
    .eq("id", batchId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .maybeSingle();
  if (!batch) return fail("Batch does not exist or is inactive/deleted.");

  const { data: trainer } = await supabase
    .from("trainersinfo")
    .select("id")
    .eq("id", trainerId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .maybeSingle();
  if (!trainer) return fail("Trainer does not exist or is inactive/deleted.");

  const { data: college } = await supabase
    .from("college")
    .select("collegeCode")
    .eq("id", batch.collegeId)
    .maybeSingle();
  const collegeCode = college?.collegeCode ?? "";

  // Generate a unique attendance code (LUC<collegeCode><6-digit random>).
  let attendenceCode = "";
  for (let attempt = 0; attempt < 10; attempt++) {
    const random = Math.floor(Math.random() * 900000) + 100000;
    attendenceCode = `LUC${collegeCode}${random}`;
    const { count } = await supabase
      .from("sessiondetails")
      .select("id", { count: "exact", head: true })
      .eq("deleteStatus", 0)
      .eq("isActive", 1)
      .eq("attendenceCode", attendenceCode);
    if ((count ?? 0) === 0) break;
  }

  const { data: session, error } = await supabase
    .from("sessiondetails")
    .insert({ batchId, sessionName, date, time, type, remarks, venueORlink, trainerId, attendenceCode })
    .select()
    .single();
  if (error) return fail(error.message);

  // Create an attendance row for each student in the batch (core side effect).
  const { data: students } = await supabase
    .from("student")
    .select("id")
    .eq("batchId", batchId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1);
  if (students?.length) {
    await supabase
      .from("attendence")
      .insert(students.map((s) => ({ studId: s.id, sessionId: session.id })));
  }
  // TODO(notify): Firebase push + WhatsApp + email to each student.

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Created Session");
  return ok(session);
}
