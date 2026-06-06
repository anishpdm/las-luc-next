import { PageHeader } from "./PageHeader";

/**
 * Placeholder for admin sections not yet ported in the foundation slice.
 * Each will follow the exact pattern proven by the Colleges module
 * (server list page + DataTable + route handlers carrying the ported logic).
 */
export function ComingSoon({ title }: { title: string }) {
  return (
    <div>
      <PageHeader title={title} />
      <div className="card flex flex-col items-center justify-center gap-3 p-16 text-center">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-2xl">
          🚧
        </span>
        <p className="text-lg font-semibold text-slate-900">Module in progress</p>
        <p className="max-w-md text-sm text-slate-500">
          This section will be built on the same pattern as the Colleges module —
          a searchable data table backed by ported business-logic route handlers.
        </p>
      </div>
    </div>
  );
}
