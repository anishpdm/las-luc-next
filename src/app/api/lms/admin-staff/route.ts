import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed } from "@/lib/api";
import { createStaffAuthUser, deleteStaffAuthUser } from "@/lib/staff-auth";
import * as V from "@/lib/validate";

const SALT_ROUNDS = 10;

/**
 * POST /api/lms/admin-staff — create an admin-staff member.
 * Ported from `adminStaff.controller.js#create` + `adminStaff.model.js#create`:
 *   - validates name/phone/address/aadhar/email/password
 *   - email + aadhar must be unique among active rows
 *   - phone normalized (strip +91); password bcrypt-hashed into the row
 * Additionally (Supabase Auth migration) creates a Supabase Auth account with
 * role=admin_staff so this person can sign in to the Admin Staff portal.
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return fail("Unauthorized User !!!");

  const body = await req.json();
  const { AdStaffName, PhNo, Address, AadharNo, Email, Password } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(AdStaffName).isValid) errors.name = V.isEmpty(AdStaffName).message;
  if (!V.isValidName(AdStaffName).isValid) errors.name = V.isValidName(AdStaffName).message;
  if (!V.isValidMobileNumber(PhNo).isValid) errors.mobile = V.isValidMobileNumber(PhNo).message;
  if (V.isEmpty(Address).isValid) errors.address = V.isEmpty(Address).message;
  if (!V.isValidAddress(Address).isValid) errors.address = V.isValidAddress(Address).message;
  if (!V.isValidAadhar(AadharNo).isValid) errors.aadharno = V.isValidAadhar(AadharNo).message;
  if (!V.isValidEmail(Email).isValid) errors.email = V.isValidEmail(Email).message;
  if (!V.isValidPassword(Password).isValid) errors.password = V.isValidPassword(Password).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: emailExists } = await supabase
    .from("admin_staff").select("id").eq("Email", Email).eq("deleteStatus", 0).eq("isActive", 1).maybeSingle();
  if (emailExists) return fail("Admin staff with this email already exists.");

  const { data: aadharExists } = await supabase
    .from("admin_staff").select("id").eq("AadharNo", AadharNo).eq("deleteStatus", 0).eq("isActive", 1).maybeSingle();
  if (aadharExists) return fail("Admin staff with this Aadhar already exists.");

  const formattedPhone = /^(\+91\s?|91\s?)/.test(PhNo) ? PhNo.replace(/^(\+91\s?|91\s?)/, "") : PhNo;
  const hashed = await bcrypt.hash(Password, SALT_ROUNDS);

  const { data, error } = await supabase
    .from("admin_staff")
    .insert({ AdStaffName, PhNo: formattedPhone, Address, AadharNo, Email, Password: hashed, emailVerified: 1 })
    .select("id, AdStaffName, PhNo, Address, AadharNo, Email")
    .single();
  if (error) return fail(error.message);

  const authResult = await createStaffAuthUser({
    email: Email,
    password: Password,
    role: "admin_staff",
    refId: data.id,
    fullName: AdStaffName,
  });
  if ("error" in authResult) {
    // Roll back the row so we don't leave a member who can never log in.
    await supabase.from("admin_staff").delete().eq("id", data.id);
    return fail(`Auth account creation failed: ${authResult.error}`);
  }

  // TODO(email): admStaffAddHTMLContent welcome email via SendGrid.
  return ok(data);
}
