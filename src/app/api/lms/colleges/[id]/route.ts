import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * PATCH /api/lms/colleges/:id — update a college.
 * Ported from `college.controller.js#updateCollege` (same validation set).
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized Access!!!");
  }

  const id = Number(params.id);
  const body = await req.json();
  const { collegeName, collegeCode, collegeAddress, website, email, collegePhNo, collegeMobileNumber } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(collegeName).isValid) errors.name = V.isEmpty(collegeName).message;
  if (!V.isValidName(collegeName).isValid) errors.name = V.isValidName(collegeName).message;
  if (V.isEmpty(collegeCode).isValid) errors.code = V.isEmpty(collegeCode).message;
  if (!V.acceptOnlyCapitalLetters(collegeCode).isValid)
    errors.code = V.acceptOnlyCapitalLetters(collegeCode).message;
  if (!V.isValidAddress(collegeAddress).isValid)
    errors.address = V.isValidAddress(collegeAddress).message;
  if (!V.isValidEmail(email).isValid) errors.email = V.isValidEmail(email).message;
  if (!V.isValidMobileNumber(collegeMobileNumber).isValid)
    errors.mobile = V.isValidMobileNumber(collegeMobileNumber).message;
  if (website && !V.isValidWebsite(website).isValid)
    errors.website = V.isValidWebsite(website).message;

  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const formattedMobile = /^(\+91\s?|91\s?)/.test(collegeMobileNumber)
    ? collegeMobileNumber.replace(/^(\+91\s?|91\s?)/, "")
    : collegeMobileNumber;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("college")
    .update({
      collegeName,
      collegeCode,
      collegeAddress,
      website,
      email,
      collegePhNo,
      collegeMobileNumber: formattedMobile,
      updatedDate: new Date().toISOString().slice(0, 10),
      updatedStatus: 1,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("College Details Not Found..");

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Updated College");
  return ok(data, { status: "College Details Updated" });
}

/**
 * DELETE /api/lms/colleges/:id — soft delete (deleteStatus = 1),
 * matching the legacy `deleteCollege` behaviour.
 */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return fail("Unauthorized User!!");

  const id = Number(params.id);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("college")
    .update({ deleteStatus: 1 })
    .eq("id", id)
    .select("id")
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("College id not found.");

  await logAdminStaff(0, "Admin Deleted College");
  return ok(undefined, { status: "College deleted." });
}
