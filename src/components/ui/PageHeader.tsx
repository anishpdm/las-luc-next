import Link from "next/link";
import { Icon } from "./icons";

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: { label: string; href: string };
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {action && (
        <Link href={action.href} className="btn-primary">
          <Icon.plus className="h-4 w-4" />
          {action.label}
        </Link>
      )}
    </div>
  );
}
