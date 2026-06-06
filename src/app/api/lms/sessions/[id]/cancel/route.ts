import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, logAdminStaff } from "@/lib/api";

/**
 * PATCH /api/lms/sessions/:id/cancel — mark a session cancelled.
 * Ported from `session.controller.js#cancelSession` (sets cancelStatus = 1).
 */
export async function PATCH(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("sessiondetails")
    .update({ cancelStatus: 1 })
    .eq("id", Number(params.id))
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .select("id")
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("Session Not Found.");

  // TODO(notify): cancellation email / WhatsApp to enrolled students.
  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Cancelled Session");
  return ok(undefined, { status: "Session Cancelled." });
}
