import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail } from "@/lib/api";

/**
 * DELETE /api/lms/community-managers/:id — soft delete (deleteStatus=1, isActive=0).
 * Ported from `communityManager.controller.js#deleteCommunityManager`.
 */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User !!!");
  }

  const supabase = createAdminClient();
  const { error } = await supabase
    .from("communitymanagers")
    .update({ deleteStatus: 1, isActive: 0 })
    .eq("id", Number(params.id))
    .eq("deleteStatus", 0)
    .eq("isActive", 1);

  if (error) return fail(error.message);
  return ok();
}
