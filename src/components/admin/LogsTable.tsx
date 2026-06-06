"use client";

import { DataTable, type Column } from "@/components/ui/DataTable";

export type LogEntry = {
  id: number;
  who: string;
  action: string;
  at: string;
};

export function LogsTable({ entries }: { entries: LogEntry[] }) {
  const columns: Column<LogEntry>[] = [
    {
      key: "who",
      header: "User",
      render: (e) => <span className="font-medium text-slate-900">{e.who}</span>,
    },
    { key: "action", header: "Action" },
    {
      key: "at",
      header: "When",
      className: "whitespace-nowrap",
      render: (e) => new Date(e.at).toLocaleString(),
    },
  ];

  return (
    <DataTable
      columns={columns}
      rows={entries}
      searchKeys={["who", "action"]}
      emptyText="No log entries."
    />
  );
}
