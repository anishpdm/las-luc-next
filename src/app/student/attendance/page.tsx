import { createAdminClient } from "@/lib/supabase/admin";
import { getStudentContext } from "@/lib/student";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/ui/DataTable";
import { MarkAttendance } from "@/components/student/MarkAttendance";

export const dynamic = "force-dynamic";

export default async function StudentAttendance() {
  const ctx = await getStudentContext();
  const supabase = createAdminClient();

  const { data: records } = await supabase
    .from("attendence").select("sessionId, status").eq("studId", ctx.student.id);
  const sessionIds = [...new Set((records ?? []).map((r) => r.sessionId))];
  const { data: sessions } = sessionIds.length
    ? await supabase.from("sessiondetails").select("id, sessionName, date").in("id", sessionIds)
    : { data: [] };
  const sById = new Map((sessions ?? []).map((s) => [s.id, s]));

  const rows = (records ?? [])
    .map((r) => {
      const sess = sById.get(r.sessionId);
      if (!sess) return null;
      return {
        session: sess.sessionName,
        date: new Date(sess.date).toLocaleDateString(),
        _date: sess.date,
        status: r.status === 1 ? "Present" : "Absent",
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a!._date < b!._date ? 1 : -1)) as { session: string; date: string; status: string }[];

  const total = rows.length;
  const present = rows.filter((r) => r.status === "Present").length;
  const pct = total ? Math.round((present / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <PageHeader title="Attendance" description={`You're ${pct}% present (${present}/${total} sessions).`} />
      <MarkAttendance />
      <DataTable
        rows={rows}
        searchKeys={["session"]}
        emptyText="No attendance records yet."
        columns={[
          { key: "session", header: "Session" },
          { key: "date", header: "Date" },
          {
            key: "status",
            header: "Status",
            render: (r) => (r.status === "Present" ? <span className="badge-green">Present</span> : <span className="badge-red">Absent</span>),
          },
        ]}
      />
    </div>
  );
}
