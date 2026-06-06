import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail } from "@/lib/api";

/**
 * POST /api/lms/community-managers  body: { studentId, batchId }
 * Ported from `communityManager.controller.js#createCommunityManager` +
 * model#create: if a (studentId, batchId) record already exists it is
 * reactivated (deleteStatus=0, isActive=1); otherwise a new row is inserted.
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User !!!");
  }

  const { studentId, batchId } = await req.json();
  const supabase = createAdminClient();

  const { data: existing } = await supabase
    .from("communitymanagers")
    .select("id")
    .eq("studentId", studentId)
    .eq("batchId", batchId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from("communitymanagers")
      .update({ deleteStatus: 0, isActive: 1 })
      .eq("id", existing.id);
    if (error) return fail(error.message);
    return ok({ id: existing.id, studentId, batchId });
  }

  const { data, error } = await supabase
    .from("communitymanagers")
    .insert({ studentId, batchId })
    .select()
    .single();
  if (error) return fail(error.message);
  return ok(data);
}
