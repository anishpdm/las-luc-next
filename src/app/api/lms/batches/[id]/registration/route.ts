import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail } from "@/lib/api";

/**
 * PATCH /api/lms/batches/:id/registration  body: { open: boolean }
 * Ported from `changeRegistrationStatusToAvailable` / `...ToNotAvailable`.
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User !!!");
  }

  const { open } = await req.json();
  const supabase = createAdminClient();
  const { error } = await supabase
    .from("batches")
    .update({ registrationStatus: open ? 1 : 0 })
    .eq("id", Number(params.id));

  if (error) return fail(error.message);
  return ok(undefined, {
    status: open
      ? "Registration Status Changed To Open."
      : "Registration Status Changed To Unavailable.",
  });
}
