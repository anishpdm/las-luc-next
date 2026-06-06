import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import { deleteStaffAuthUser } from "@/lib/staff-auth";
import * as V from "@/lib/validate";

/**
 * PATCH /api/lms/college-staff/:id — update a college-staff member.
 * Ported from `clgStaff.controller.js#collegeStaffUpdate`:
 *   - validates name/address/phone/department/aadhar (email + password fixed)
 *   - profilePic only updated when supplied (file upload deferred to Storage)
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const id = Number(params.id);
  const body = await req.json();
  const { collegeStaffName, clgStaffAddress, phNo, department, aadharNo, profilePic } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(collegeStaffName).isValid) errors.name = "Name is required.";
  if (!V.isValidName(collegeStaffName).isValid) errors.name = V.isValidName(collegeStaffName).message;
  if (V.isEmpty(clgStaffAddress).isValid) errors.address = "Address is required.";
  if (!V.isValidAddress(clgStaffAddress).isValid) errors.address = V.isValidAddress(clgStaffAddress).message;
  if (V.isEmpty(phNo).isValid) errors.phNo = "Mobile number is required.";
  if (!V.isValidMobileNumber(phNo).isValid) errors.phNo = V.isValidMobileNumber(phNo).message;
  if (V.isEmpty(department).isValid) errors.department = "Department is required.";
  if (V.isEmpty(aadharNo).isValid) errors.aadharnumber = "Aadhar number is required.";
  if (!V.isValidAadhar(aadharNo).isValid) errors.aadharnumber = V.isValidAadhar(aadharNo).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const formattedPhone = /^(\+91\s?|91\s?)/.test(phNo) ? phNo.replace(/^(\+91\s?|91\s?)/, "") : phNo;
  const update: Record<string, unknown> = {
    collegeStaffName,
    clgStaffAddress,
    phNo: formattedPhone,
    department,
    aadharNo,
    updatedDate: new Date().toISOString().slice(0, 10),
    updateStatus: 1,
  };
  if (profilePic) update.profilePic = profilePic;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("college_staff")
    .update(update)
    .eq("id", id).eq("deleteStatus", 0).eq("isActive", 1)
    .select("id, collegeStaffName, email, phNo, department")
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("College Staff Details Not Found.");

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Updated College Staff");
  return ok(data, { status: "College Staff Updated" });
}

/** DELETE — soft delete + remove the Supabase Auth account. */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return fail("Unauthorized User!!");

  const id = Number(params.id);
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("college_staff")
    .update({ isActive: 0, deleteStatus: 1 })
    .eq("id", id).eq("isActive", 1).eq("deleteStatus", 0)
    .select("id").single();

  if (error) return fail("Error Deleting College Staff.");
  if (!data) return fail("College Staff Not Found.");

  await deleteStaffAuthUser("college_staff", id);
  await logAdminStaff(0, "Admin Deleted College Staff");
  return ok(undefined, { status: "College Staff Deleted." });
}
