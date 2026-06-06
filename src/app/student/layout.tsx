import { requireRole } from "@/lib/auth";
import { AppShell } from "@/components/ui/AppShell";
import type { NavItem } from "@/components/ui/Sidebar";

const nav: NavItem[] = [
  { href: "/student/dashboard", label: "Dashboard", icon: "dashboard" },
];

export default async function Layout({ children }: { children: React.ReactNode }) {
  const profile = await requireRole("student");
  return (
    <AppShell
      title="Student"
      subtitle="Portal"
      heading="Dashboard"
      userName={profile.full_name ?? profile.email ?? "Student"}
      loginPath="/student/login"
      nav={nav}
    >
      {children}
    </AppShell>
  );
}
