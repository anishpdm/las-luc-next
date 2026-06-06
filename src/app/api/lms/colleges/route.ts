import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/colleges  — create a college.
 * Ported from the legacy `college.controller.js#collegeCreate`:
 *   - identical field validation
 *   - strips a leading +91 / 91 from the mobile number
 *   - writes an admin audit-log entry
 * (S3 image upload + SendGrid email are handled separately; see README.)
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const body = await req.json();
  const {
    collegeName,
    collegeCode,
    collegeAddress,
    website = null,
    email,
    collegePhNo = "",
    collegeMobileNumber,
    collegeImage = "",
  } = body;

  const errors: Record<string, string | undefined> = {};

  if (V.isEmpty(collegeName).isValid) errors.name = V.isEmpty(collegeName).message;
  if (!V.isValidName(collegeName).isValid) errors.name = V.isValidName(collegeName).message;
  if (V.isEmpty(collegeCode).isValid) errors.code = V.isEmpty(collegeCode).message;
  if (!V.acceptOnlyCapitalLetters(collegeCode).isValid)
    errors.code = V.acceptOnlyCapitalLetters(collegeCode).message;
  if (!V.isValidAddress(collegeAddress).isValid)
    errors.address = V.isValidAddress(collegeAddress).message;
  if (V.isEmpty(collegeAddress).isValid) errors.address = V.isEmpty(collegeAddress).message;
  if (!V.isValidEmail(email).isValid) errors.email = V.isValidEmail(email).message;
  if (V.isEmpty(email).isValid) errors.email = V.isEmpty(email).message;
  if (!V.isValidPhoneNumber(collegePhNo).isValid)
    errors.phone = V.isValidPhoneNumber(collegePhNo).message;
  if (!V.isValidMobileNumber(collegeMobileNumber).isValid)
    errors.mobile = V.isValidMobileNumber(collegeMobileNumber).message;
  if (V.isEmpty(collegeMobileNumber).isValid)
    errors.mobile = V.isEmpty(collegeMobileNumber).message;

  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const formattedMobile = /^(\+91\s?|91\s?)/.test(collegeMobileNumber)
    ? collegeMobileNumber.replace(/^(\+91\s?|91\s?)/, "")
    : collegeMobileNumber;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("college")
    .insert({
      collegeName,
      collegeCode,
      collegeAddress,
      website,
      email,
      collegePhNo,
      collegeMobileNumber: formattedMobile,
      collegeImage,
    })
    .select()
    .single();

  if (error) return fail(error.message);

  // TODO(email): mailContents.collegeHtmlContent(collegeName) via SendGrid.
  await logAdminStaff(
    profile.role === "admin" ? 0 : profile.ref_id ?? 0,
    profile.role === "admin" ? "Admin Created College" : "Admin Staff Created College",
  );

  return ok(data);
}
