import { requireRole } from "@/lib/auth";
import { AppShell } from "@/components/ui/AppShell";
import type { NavItem } from "@/components/ui/Sidebar";

const nav: NavItem[] = [
  { href: "/college-staff/dashboard", label: "Dashboard", icon: "dashboard" },
];

export default async function Layout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("college_staff");
  return (
    <AppShell
      title="College Staff"
      subtitle="Portal"
      heading="Dashboard"
      userName={profile.full_name ?? profile.email ?? "College Staff"}
      loginPath="/college-staff/login"
      nav={nav}
    >
      {children}
    </AppShell>
  );
}
