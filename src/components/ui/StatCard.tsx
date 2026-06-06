import { Icon } from "./icons";

export function StatCard({
  label,
  value,
  icon,
  accent = "brand",
}: {
  label: string;
  value: number | string;
  icon: keyof typeof Icon;
  accent?: "brand" | "emerald" | "amber" | "rose";
}) {
  const IconCmp = Icon[icon];
  const accents: Record<string, string> = {
    brand: "bg-brand-50 text-brand-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };
  return (
    <div className="card flex items-center gap-4 p-5 animate-fade-in">
      <span className={`flex h-12 w-12 items-center justify-center rounded-xl ${accents[accent]}`}>
        <IconCmp className="h-6 w-6" />
      </span>
      <div>
        <p className="text-2xl font-bold text-slate-900">{value}</p>
        <p className="text-sm text-slate-500">{label}</p>
      </div>
    </div>
  );
}
