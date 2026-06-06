import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * PATCH /api/lms/batches/:id — update a batch.
 * Ported from `batches.controller.js#batchUpdate`:
 *   - regEndDate must be in the future, batchDesc required, batchAmount > 0
 *   - the parent college must still exist and be active
 */
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const id = Number(params.id);
  const body = await req.json();
  const { collegeId, batchName, regStartDate, regEndDate, batchDesc, batchAmount } = body;

  const errors: Record<string, string | undefined> = {};
  if (!V.isDateGreaterThanToday(regEndDate).isValid)
    errors.regEndDate = V.isDateGreaterThanToday(regEndDate).message;
  if (V.isEmpty(batchDesc).isValid) errors.batchDesc = V.isEmpty(batchDesc).message;
  if (!V.isValidAmount(batchAmount).isValid) errors.batchAmount = V.isValidAmount(batchAmount).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  const { data: college } = await supabase
    .from("college")
    .select("id")
    .eq("id", collegeId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .maybeSingle();
  if (!college) return fail("College not found or inactive.");

  const { data, error } = await supabase
    .from("batches")
    .update({
      collegeId,
      batchName,
      regStartDate,
      regEndDate,
      batchDesc,
      batchAmount,
      updatedDate: new Date().toISOString().slice(0, 10),
      updateStatus: 1,
    })
    .eq("id", id)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .select()
    .single();

  if (error) return fail(error.message);
  if (!data) return fail("Batch with provided Id is not found.");

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Updated Batch");
  return ok(data, { status: "Updated Batch Details" });
}

/**
 * DELETE /api/lms/batches/:id — soft delete (isActive=0, deleteStatus=1),
 * matching `batches.model.js#batchDelete`.
 */
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin") return fail("Unauthorized User!!");

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("batches")
    .update({ isActive: 0, deleteStatus: 1 })
    .eq("id", Number(params.id))
    .eq("isActive", 1)
    .eq("deleteStatus", 0)
    .select("id")
    .single();

  if (error) return fail("Error Deleting Batch.");
  if (!data) return fail("Batch Not Found.");

  await logAdminStaff(0, "Admin Deleted Batch");
  return ok(undefined, { status: "Batch Deleted." });
}
