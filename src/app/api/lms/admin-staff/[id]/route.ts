import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed } from "@/lib/api";
import { deleteStaffAuthUser } from "@/lib/staff-auth";
import * as V from "@/lib/validate";

/**
 * PATCH /api/lms/admin-staff/:id — update an admin-staff member.
 * Ported from `adminStaff.controller.js#adminStaffUpdate` + model#updateAdminStaff:
 *   - validates name/phone/address/aadhar (email + password are not editable)
 *   - aadhar must be unique excluding this row
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return fail("Unauthorized User !!!");

  const id = Number(params.id);
  const body = await req.json();
  const { AdStaffName, PhNo, Address, AadharNo } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(AdStaffName).isValid) errors.name = V.isEmpty(AdStaffName).message;
  if (!V.isValidName(AdStaffName).isValid) errors.name = V.isValidName(AdStaffName).message;
  if (!V.isValidMobileNumber(PhNo).isValid) errors.PhNo = V.isValidMobileNumber(PhNo).message;
  if (!V.isValidAddress(Address).isValid) errors.address = V.isValidAddress(Address).message;
  if (!V.isValidAadhar(AadharNo).isValid) errors.aadharno = V.isValidAadhar(AadharNo).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: dup } = await supabase
    .from("admin_staff")
    .select("id").eq("AadharNo", AadharNo).neq("id", id).eq("deleteStatus", 0).eq("isActive", 1).maybeSingle();
  if (dup) return fail("Another admin staff already uses this Aadhar.");

  const formattedPhone = /^(\+91\s?|91\s?)/.test(PhNo) ? PhNo.replace(/^(\+91\s?|91\s?)/, "") : PhNo;

  const { data, error } = await supabase
    .from("admin_staff")
    .update({
      AdStaffName,
      PhNo: formattedPhone,
      Address,
      AadharNo,
      updatedDate: new Date().toISOString().slice(0, 10),
      updateStatus: 1,
    })
    .eq("id", id).eq("deleteStatus", 0).eq("isActive", 1)
    .select("id, AdStaffName, PhNo, Address, AadharNo, Email")
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("Admin Staff Details Not Found.");
  return ok(data, { status: "Admin Staff Updated" });
}

/** DELETE — soft delete the row and remove the Supabase Auth account. */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return fail("Unauthorized User !!!");

  const id = Number(params.id);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("admin_staff")
    .update({ isActive: 0, deleteStatus: 1 })
    .eq("id", id).eq("isActive", 1).eq("deleteStatus", 0)
    .select("id").single();

  if (error) return fail("Error Deleting Admin Staff.");
  if (!data) return fail("Admin Staff Not Found.");

  await deleteStaffAuthUser("admin_staff", id);
  return ok(undefined, { status: "Admin Staff Deleted." });
}
