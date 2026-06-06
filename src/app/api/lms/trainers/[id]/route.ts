import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * PATCH /api/lms/trainers/:id — update a trainer.
 * Ported from `trainers.controllers.js#trainerDetailsUpdate` + model#updateTrainer:
 *   - validates name/about/phone (note: legacy uses the lenient isValidPhoneNumber
 *     here, unlike create which uses isValidMobileNumber)
 *   - email and password are NOT changed on update
 *   - profilePicture is only updated when a new value is supplied
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized Access!!!");
  }

  const body = await req.json();
  const { trainerName, about, phoneNumber, profilePicture } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(trainerName).isValid) errors.trainerName = V.isEmpty(trainerName).message;
  if (!V.isValidName(trainerName).isValid) errors.trainerName = V.isValidName(trainerName).message;
  if (V.isEmpty(about).isValid) errors.about = V.isEmpty(about).message;
  if (V.isEmpty(phoneNumber).isValid) errors.phoneNumber = V.isEmpty(phoneNumber).message;
  if (!V.isValidPhoneNumber(phoneNumber).isValid) errors.phoneNumber = V.isValidPhoneNumber(phoneNumber).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const formattedPhone = /^(\+91\s?|91\s?)/.test(phoneNumber)
    ? phoneNumber.replace(/^(\+91\s?|91\s?)/, "")
    : phoneNumber;

  const update: Record<string, unknown> = {
    trainerName,
    about,
    phoneNumber: formattedPhone,
    updatedDate: new Date().toISOString().slice(0, 10),
    updateStatus: 1,
  };
  if (profilePicture) update.profilePicture = profilePicture;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("trainersinfo")
    .update(update)
    .eq("id", Number(params.id))
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .select("id, trainerName, email, phoneNumber, about, profilePicture")
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("Trainer Details Not Found!!");

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Updated Trainer");
  return ok(data, { status: "Trainer Details Updated" });
}

/** DELETE /api/lms/trainers/:id — soft delete (isActive=0, deleteStatus=1). */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return fail("Unauthorized access!!");

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("trainersinfo")
    .update({ isActive: 0, deleteStatus: 1 })
    .eq("id", Number(params.id))
    .eq("isActive", 1)
    .eq("deleteStatus", 0)
    .select("id")
    .single();

  if (error) return fail("Error Deleting Trainer.");
  if (!data) return fail("Trainer Not Found.");

  await logAdminStaff(0, "Admin Deleted Trainer");
  return ok(undefined, { status: "Trainer Deleted." });
}
