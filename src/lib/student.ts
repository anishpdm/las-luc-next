import { createAdminClient } from "@/lib/supabase/admin";
import { requireRole, type Profile } from "@/lib/auth";

export type StudentRecord = {
  id: number;
  collegeId: number;
  batchId: number;
  membership_no: string;
  studName: string;
  studDept: string;
  course: string;
  studEmail: string;
  studPhNo: string;
  studProfilePic: string | null;
  rollNo: number;
  admNo: string | null;
  validity: string | null;
  isVerified: number;
  isPaid: number;
};

export type StudentContext = {
  profile: Profile;
  student: StudentRecord;
  collegeName: string;
  batchName: string;
};

/** Guards a Student page and loads the student's record + batch/college names. */
export async function getStudentContext(): Promise<StudentContext> {
  const profile = await requireRole("student");
  const supabase = createAdminClient();

  const { data: student } = await supabase
    .from("student")
    .select("id, collegeId, batchId, membership_no, studName, studDept, course, studEmail, studPhNo, studProfilePic, rollNo, admNo, validity, isVerified, isPaid")
    .eq("id", profile.ref_id)
    .single();

  const [{ data: batch }, { data: college }] = await Promise.all([
    student ? supabase.from("batches").select("batchName").eq("id", student.batchId).single() : Promise.resolve({ data: null }),
    student ? supabase.from("college").select("collegeName").eq("id", student.collegeId).single() : Promise.resolve({ data: null }),
  ]);

  return {
    profile,
    student: student as StudentRecord,
    collegeName: college?.collegeName ?? "—",
    batchName: batch?.batchName ?? "—",
  };
}
