import { createAdminClient } from "@/lib/supabase/admin";
import { PageHeader } from "@/components/ui/PageHeader";
import { NotificationComposer } from "@/components/admin/NotificationComposer";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const supabase = createAdminClient();

  const [{ data: batches }, { data: colleges }, { data: recent }] = await Promise.all([
    supabase.from("batches").select("id, collegeId, batchName").eq("deleteStatus", 0).eq("isActive", 1),
    supabase.from("college").select("id, collegeName").eq("deleteStatus", 0),
    supabase
      .from("notifications")
      .select("id, batchId, title, message, sendDateTime")
      .order("sendDateTime", { ascending: false })
      .limit(15),
  ]);

  const collegeName = new Map((colleges ?? []).map((c) => [c.id, c.collegeName]));
  const batchName = new Map((batches ?? []).map((b) => [b.id, b.batchName]));
  const batchOptions = (batches ?? []).map((b) => ({
    id: b.id,
    label: `${b.batchName} — ${collegeName.get(b.collegeId) ?? "—"}`,
  }));

  return (
    <div>
      <PageHeader title="Notifications" description="Send an announcement to all students in a batch." />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <NotificationComposer batches={batchOptions} />

        <div className="card p-6">
          <h3 className="mb-4 text-lg font-semibold text-slate-900">Recent Notifications</h3>
          <ul className="divide-y divide-slate-100">
            {(recent ?? []).length === 0 ? (
              <li className="py-6 text-center text-sm text-slate-400">No notifications sent yet.</li>
            ) : (
              (recent ?? []).map((n) => (
                <li key={n.id} className="py-3">
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-slate-900">{n.title}</p>
                    <span className="text-xs text-slate-400">
                      {new Date(n.sendDateTime as string).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">{n.message}</p>
                  <p className="mt-1 text-xs text-brand-600">{batchName.get(n.batchId) ?? `Batch #${n.batchId}`}</p>
                </li>
              ))
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
