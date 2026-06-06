import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/materials — add a learning material to a batch.
 * Ported from `material.controller.js#createMaterial` + `material.model.js#materialCreate`:
 *   - validates batchId/fileName/materialDesc/remarks/materialType/uploadFile
 *   - parent batch must be active; fileName unique within the batch
 *   - uploadFile is a URL (file upload moves to Supabase Storage later)
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const body = await req.json();
  const { batchId, fileName, materialDesc, remarks, materialType, uploadFile = "" } = body;

  const errors: Record<string, string | undefined> = {};
  if (!V.isValidAmount(batchId).isValid) errors.batchId = V.isValidAmount(batchId).message;
  if (V.isEmpty(batchId).isValid) errors.batchId = V.isEmpty(batchId).message;
  if (V.isEmpty(fileName).isValid) errors.fileName = V.isEmpty(fileName).message;
  if (V.isEmpty(materialDesc).isValid) errors.materialDesc = V.isEmpty(materialDesc).message;
  if (V.isEmpty(remarks).isValid) errors.remarks = V.isEmpty(remarks).message;
  if (V.isEmpty(materialType).isValid) errors.materialType = V.isEmpty(materialType).message;
  if (uploadFile && !V.isValidWebsite(uploadFile).isValid) errors.website = V.isValidWebsite(uploadFile).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: batch } = await supabase
    .from("batches").select("id").eq("id", batchId).eq("deleteStatus", 0).eq("isActive", 1).maybeSingle();
  if (!batch) return fail("Batch does not exist or is inactive/deleted.");

  const { count } = await supabase
    .from("materials").select("id", { count: "exact", head: true })
    .eq("batchId", batchId).eq("deleteStatus", 0).eq("isActive", 1).ilike("fileName", fileName);
  if ((count ?? 0) > 0) return fail("A material with this file name already exists for this batch.");

  const { data, error } = await supabase
    .from("materials")
    .insert({ batchId, fileName, materialDesc, uploadFile, remarks, materialType })
    .select()
    .single();
  if (error) return fail(error.message);

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Added Material");
  return ok(data);
}
