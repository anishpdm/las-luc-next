import { AppShell } from "@/components/ui/AppShell";
import type { NavItem } from "@/components/ui/Sidebar";
import { getCollegeStaffContext } from "@/lib/college-staff";

const nav: NavItem[] = [
  { href: "/college-staff/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/college-staff/batches", label: "Batches", icon: "batch" },
  { href: "/college-staff/students", label: "Students", icon: "trainer" },
  { href: "/college-staff/verify", label: "Verify Students", icon: "users" },
  { href: "/college-staff/sessions", label: "Sessions", icon: "session" },
];

export default async function Layout({ children }: { children: React.ReactNode }) {
  const ctx = await getCollegeStaffContext();
  return (
    <AppShell
      title="College Staff"
      subtitle={ctx.collegeName}
      heading="College Portal"
      userName={ctx.staffName}
      loginPath="/college-staff/login"
      nav={nav}
    >
      {children}
    </AppShell>
  );
}
