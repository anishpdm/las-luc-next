import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { createAdminClient } from "@/lib/supabase/admin";
import { getProfile } from "@/lib/auth";
import { ok, fail, validationFailed, logAdminStaff } from "@/lib/api";
import * as V from "@/lib/validate";

const SALT_ROUNDS = 10;

/**
 * POST /api/lms/trainers — create a trainer.
 * Ported from `trainers.controllers.js#createTrainer` + `trainers.model.js#create`:
 *   - validates name/about/email/password/phone
 *   - email must be unique (active), phone normalized (strip +91)
 *   - password is bcrypt-hashed before storage (preserves legacy behaviour)
 */
export async function POST(req: NextRequest) {
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && profile.role !== "admin_staff")) {
    return fail("Unauthorized access!!");
  }

  const body = await req.json();
  const { trainerName, about, email, password, phoneNumber, profilePicture = "" } = body;

  const errors: Record<string, string | undefined> = {};
  if (V.isEmpty(trainerName).isValid) errors.trainerName = "Please enter your name";
  if (V.isEmpty(about).isValid) errors.about = "Please enter something about you";
  if (V.isEmpty(email).isValid) errors.email = "Please enter your email";
  if (V.isEmpty(password).isValid) errors.password = "Please enter your password";
  if (V.isEmpty(phoneNumber).isValid) errors.phoneNumber = "Please enter your mobile number";
  if (!V.isValidName(trainerName).isValid) errors.trainerName = V.isValidName(trainerName).message;
  if (!V.isValidEmail(email).isValid) errors.email = "Please enter a valid email";
  if (!V.isValidMobileNumber(phoneNumber).isValid) errors.phoneNumber = "Please enter a valid mobile number";
  if (!V.isValidPassword(password).isValid) errors.password = V.isValidPassword(password).message;
  if (Object.values(errors).some(Boolean)) return validationFailed(errors);

  const supabase = createAdminClient();

  // Email must be unique among active trainers (legacy uses a BINARY match).
  const { data: existing } = await supabase
    .from("trainersinfo")
    .select("id")
    .eq("email", email)
    .eq("deleteStatus", 0)
    .eq("isActive", 1)
    .maybeSingle();
  if (existing) return fail("Trainer with this email already exists.");

  const formattedPhone = /^(\+91\s?|91\s?)/.test(phoneNumber)
    ? phoneNumber.replace(/^(\+91\s?|91\s?)/, "")
    : phoneNumber;
  const hashed = await bcrypt.hash(password, SALT_ROUNDS);

  const { data, error } = await supabase
    .from("trainersinfo")
    .insert({ trainerName, about, email, password: hashed, phoneNumber: formattedPhone, profilePicture })
    .select("id, trainerName, email, phoneNumber, about, profilePicture")
    .single();
  if (error) return fail(error.message);

  await logAdminStaff(profile.role === "admin" ? 0 : profile.ref_id ?? 0, "Created Trainer");
  return ok(data);
}
