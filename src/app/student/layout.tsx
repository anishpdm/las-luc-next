import { AppShell } from "@/components/ui/AppShell";
import type { NavItem } from "@/components/ui/Sidebar";
import { getStudentContext } from "@/lib/student";

const nav: NavItem[] = [
  { href: "/student/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/student/sessions", label: "Sessions", icon: "session" },
  { href: "/student/tasks", label: "Tasks", icon: "task" },
  { href: "/student/materials", label: "Materials", icon: "log" },
  { href: "/student/attendance", label: "Attendance", icon: "users" },
  { href: "/student/refund", label: "Refund", icon: "refund" },
  { href: "/student/profile", label: "Profile", icon: "trainer" },
];

export default async function Layout({ children }: { children: React.ReactNode }) {
  const ctx = await getStudentContext();
  return (
    <AppShell
      title="Student"
      subtitle={ctx.batchName}
      heading="Student Portal"
      userName={ctx.student?.studName ?? ctx.profile.full_name ?? "Student"}
      loginPath="/student/login"
      nav={nav}
    >
      {children}
    </AppShell>
  );
}
