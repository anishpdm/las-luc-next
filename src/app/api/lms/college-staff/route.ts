import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import { createStaffAuthUser } from "@/lib/staff-auth";
import * as V from "@/lib/validate";

const SALT_ROUNDS = 10;

/**
 * POST /api/lms/college-staff — create a college-staff member.
 * Ported from `clgStaff.controller.js#clgStaffCreate` + `clgStaff.model.js#clgStaffCreate`:
 *   - validates collegeId/name/address/email/phone/department/password/aadhar
 *   - parent college must be active; aadhar + email unique among active rows
 *   - phone normalized; password bcrypt-hashed into the row
 * Also creates a Supabase Auth account (role=college_staff) for the portal login.
 * (profilePic file upload deferred to Supabase Storage — accepts a URL for now.)
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const body = await req.json();
  const { collegeId, collegeStaffName, clgStaffAddress, email, phNo, department, password, aadharNo, profilePic = "" } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(collegeId).isValid) errors.id = V.isEmpty(collegeId).message;
  if (V.isEmpty(collegeStaffName).isValid) errors.name = V.isEmpty(collegeStaffName).message;
  if (!V.isValidName(collegeStaffName).isValid) errors.name = V.isValidName(collegeStaffName).message;
  if (V.isEmpty(clgStaffAddress).isValid) errors.address = V.isEmpty(clgStaffAddress).message;
  if (!V.isValidAddress(clgStaffAddress).isValid) errors.address = V.isValidAddress(clgStaffAddress).message;
  if (V.isEmpty(email).isValid) errors.email = V.isEmpty(email).message;
  if (!V.isValidEmail(email).isValid) errors.email = V.isValidEmail(email).message;
  if (V.isEmpty(phNo).isValid) errors.mobile = V.isEmpty(phNo).message;
  if (!V.isValidMobileNumber(phNo).isValid) errors.mobile = V.isValidMobileNumber(phNo).message;
  if (V.isEmpty(department).isValid) errors.dept = V.isEmpty(department).message;
  if (V.isEmpty(password).isValid) errors.password = V.isEmpty(password).message;
  if (!V.isValidPassword(password).isValid) errors.password = V.isValidPassword(password).message;
  if (V.isEmpty(aadharNo).isValid) errors.aadharnumber = V.isEmpty(aadharNo).message;
  if (!V.isValidAadhar(aadharNo).isValid) errors.aadharnumber = V.isValidAadhar(aadharNo).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: college } = await supabase
    .from("college").select("id").eq("id", collegeId).eq("deleteStatus", 0).eq("isActive", 1).maybeSingle();
  if (!college) return fail("College not found or inactive.");

  const { data: aadharExists } = await supabase
    .from("college_staff").select("id").eq("aadharNo", aadharNo).eq("deleteStatus", 0).eq("isActive", 1).maybeSingle();
  if (aadharExists) return fail("College staff with this Aadhar already exists.");

  const { data: emailExists } = await supabase
    .from("college_staff").select("id").eq("email", email).eq("deleteStatus", 0).eq("isActive", 1).maybeSingle();
  if (emailExists) return fail("College staff with this email already exists.");

  const formattedPhone = /^(\+91\s?|91\s?)/.test(phNo) ? phNo.replace(/^(\+91\s?|91\s?)/, "") : phNo;
  const hashed = await bcrypt.hash(password, SALT_ROUNDS);

  const { data, error } = await supabase
    .from("college_staff")
    .insert({
      collegeId,
      collegeStaffName,
      email,
      phNo: formattedPhone,
      aadharNo,
      clgStaffAddress,
      profilePic,
      department,
      password: hashed,
      emailVerified: 1,
    })
    .select("id, collegeId, collegeStaffName, email, phNo, aadharNo, clgStaffAddress, department, profilePic")
    .single();
  if (error) return fail(error.message);

  const authResult = await createStaffAuthUser({
    email,
    password,
    role: "college_staff",
    refId: data.id,
    fullName: collegeStaffName,
  });
  if ("error" in authResult) {
    await supabase.from("college_staff").delete().eq("id", data.id);
    return fail(`Auth account creation failed: ${authResult.error}`);
  }

  // TODO(email): welcome email via SendGrid.
  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Created College Staff");
  return ok(data);
}
