import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

/**
 * POST /api/lms/batches — create a batch.
 * Ported from `batches.controller.js#batchCreate` + `batches.model.js#batchCreate`:
 *   - validates collegeId / batchName / regStartDate / regEndDate
 *   - the parent college must exist and be active
 *   - batchName must be unique within the college
 *   - writes an admin audit-log entry
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized User!!");
  }

  const body = await req.json();
  const { collegeId, batchName, regStartDate, regEndDate, batchDesc = null, batchAmount } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(collegeId).isValid) errors.collegeid = V.isEmpty(collegeId).message;
  if (!V.isValidAmount(collegeId).isValid) errors.collegeid = V.isValidAmount(collegeId).message;
  if (V.isEmpty(batchName).isValid) errors.name = V.isEmpty(batchName).message;
  if (V.isEmpty(regStartDate).isValid) errors.regstartdate = V.isEmpty(regStartDate).message;
  if (!V.isValidDate(regStartDate).isValid) errors.regstartdate = V.isValidDate(regStartDate).message;
  if (V.isEmpty(regEndDate).isValid) errors.regenddate = V.isEmpty(regEndDate).message;
  if (!V.isLaterDate(regEndDate, regStartDate).isValid)
    errors.regenddate = V.isLaterDate(regEndDate, regStartDate).message;
  if (!V.isValidDate(regEndDate).isValid) errors.regenddate = V.isValidDate(regEndDate).message;

  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  // Parent college must exist and be active (mirrors the model's pre-check).
  const { data: college } = await supabase
    .from("college")
    .select("id")
    .eq("id", collegeId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .maybeSingle();
  if (!college) return fail("College not found or inactive.");

  // batchName unique within the college (case-insensitive, active only).
  const { count } = await supabase
    .from("batches")
    .select("id", { count: "exact", head: true })
    .eq("collegeId", collegeId)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .ilike("batchName", batchName);
  if ((count ?? 0) > 0) return fail("Batch name already exists for this college.");

  const { data, error } = await supabase
    .from("batches")
    .insert({ collegeId, batchName, regStartDate, regEndDate, batchDesc, batchAmount })
    .select()
    .single();

  if (error) return fail(error.message);

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "New Batch Created");
  return ok(data);
}
