import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * PATCH /api/lms/materials/:id — update a material.
 * Ported from `material.controller.js#updateMaterial` + model#updateMaterial:
 *   - same validation as create; fileName unique within batch excluding self
 *   - uploadFile only updated when supplied
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const id = Number(params.id);
  const body = await req.json();
  const { batchId, fileName, materialDesc, remarks, materialType, uploadFile } = body;

  const errors: Record<string, string | undefined> = {};
  if (!V.isValidAmount(batchId).isValid) errors.batchId = V.isValidAmount(batchId).message;
  if (V.isEmpty(fileName).isValid) errors.fileName = V.isEmpty(fileName).message;
  if (V.isEmpty(materialDesc).isValid) errors.materialDesc = V.isEmpty(materialDesc).message;
  if (V.isEmpty(remarks).isValid) errors.remarks = V.isEmpty(remarks).message;
  if (V.isEmpty(materialType).isValid) errors.materialType = V.isEmpty(materialType).message;
  if (uploadFile && !V.isValidWebsite(uploadFile).isValid) errors.website = V.isValidWebsite(uploadFile).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { count } = await supabase
    .from("materials").select("id", { count: "exact", head: true })
    .eq("batchId", batchId).neq("id", id).eq("deleteStatus", 0).eq("isActive", 1).ilike("fileName", fileName);
  if ((count ?? 0) > 0) return fail("A material with this file name already exists for this batch.");

  const update: Record<string, unknown> = {
    fileName, materialDesc, remarks, batchId, materialType,
    updatedDate: new Date().toISOString().slice(0, 10), updateStatus: 1,
  };
  if (uploadFile) update.uploadFile = uploadFile;

  const { data, error } = await supabase
    .from("materials").update(update)
    .eq("id", id).eq("deleteStatus", 0).eq("isActive", 1)
    .select().single();

  if (error) return fail(error.message);
  if (!data) return fail("Material not found.");

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Updated Material");
  return ok(data, { status: "Material Updated" });
}

/** DELETE /api/lms/materials/:id — soft delete. */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("materials").update({ isActive: 0, deleteStatus: 1 })
    .eq("id", Number(params.id)).eq("isActive", 1).eq("deleteStatus", 0)
    .select("id").single();

  if (error) return fail("Error Deleting Material.");
  if (!data) return fail("Material Not Found.");

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Deleted Material");
  return ok(undefined, { status: "Material Deleted." });
}
