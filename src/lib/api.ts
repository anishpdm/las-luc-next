import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Legacy-compatible JSON envelope. The old Express controllers responded with
 * `{ status, data }`, so the ported route handlers keep that shape to minimize
 * client-side changes.
 */
export function ok(data?: unknown, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ status: "Success", data, ...extra });
}

export function fail(status: string, data?: unknown) {
  return NextResponse.json({ status, data });
}

export function validationFailed(errors: Record<string, string | undefined>) {
  return NextResponse.json({ status: "Validation failed", data: errors });
}

/** Mirror of the legacy `logAdminStaff(id, action)` audit trail. */
export async function logAdminStaff(admStaffId: number, action: string) {
  const admin = createAdminClient();
  await admin
    .from("adminstafflog")
    .insert({ AdmStaffId: admStaffId, Action: action });
}

export async function logStudent(studentId: number, action: string) {
  const admin = createAdminClient();
  await admin.from("studentlogs").insert({ StudentId: studentId, Action: action });
}

export async function logCollegeStaff(clgStaffId: number, action: string) {
  const admin = createAdminClient();
  await admin.from("clgstafflog").insert({ ClgStaffId: clgStaffId, Action: action });
}
