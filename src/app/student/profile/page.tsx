import { getStudentContext } from "@/lib/student";
import { PageHeader } from "@/components/ui/PageHeader";

export const dynamic = "force-dynamic";

export default async function StudentProfile() {
  const ctx = await getStudentContext();
  const s = ctx.student;
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString() : "—");
  const rows: [string, string][] = [
    ["Name", s.studName],
    ["Membership No", s.membership_no],
    ["Admission No", s.admNo ?? "—"],
    ["Roll No", String(s.rollNo)],
    ["Department", s.studDept],
    ["Course", s.course],
    ["Email", s.studEmail],
    ["Phone", s.studPhNo],
    ["College", ctx.collegeName],
    ["Batch", ctx.batchName],
    ["Validity", fmt(s.validity)],
  ];
  return (
    <div>
      <PageHeader title="My Profile" description="Your enrollment details." />
      <div className="card max-w-2xl divide-y divide-slate-100 p-2">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between px-4 py-3 text-sm">
            <span className="text-slate-500">{k}</span>
            <span className="font-medium text-slate-900">{v}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
