import { requireRole } from "@/lib/auth";
import { AppShell } from "@/components/ui/AppShell";
import type { NavItem } from "@/components/ui/Sidebar";

const nav: NavItem[] = [
  { href: "/admin-staff/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/admin-staff/materials", label: "Materials", icon: "task" },
  { href: "/admin-staff/evaluate", label: "Evaluate Tasks", icon: "log" },
];

export default async function Layout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("admin_staff");
  return (
    <AppShell
      title="Admin Staff"
      subtitle="Portal"
      heading="Dashboard"
      userName={profile.full_name ?? profile.email ?? "Admin Staff"}
      loginPath="/admin-staff/login"
      nav={nav}
    >
      {children}
    </AppShell>
  );
}
