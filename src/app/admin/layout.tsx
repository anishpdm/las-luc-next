import { requireRole } from "@/lib/auth";
import { AppShell } from "@/components/ui/AppShell";
import type { NavItem } from "@/components/ui/Sidebar";

const nav: NavItem[] = [
  { href: "/admin/dashboard", label: "Dashboard", icon: "dashboard" },
  { href: "/admin/colleges", label: "Colleges", icon: "college" },
  { href: "/admin/college-staff", label: "College Staff", icon: "users" },
  { href: "/admin/admin-staff", label: "Admin Staff", icon: "users" },
  { href: "/admin/batches", label: "Batches", icon: "batch" },
  { href: "/admin/sessions", label: "Sessions", icon: "session" },
  { href: "/admin/tasks", label: "Tasks", icon: "task" },
  { href: "/admin/students", label: "Students", icon: "trainer" },
  { href: "/admin/trainers", label: "Trainers", icon: "trainer" },
  { href: "/admin/refunds", label: "Refunds", icon: "refund" },
  { href: "/admin/notifications", label: "Notifications", icon: "bell" },
  { href: "/admin/logs", label: "Activity Logs", icon: "log" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireRole("admin");

  return (
    <AppShell
      title="LMS Admin"
      subtitle="Administration"
      heading="Dashboard"
      userName={profile.full_name ?? profile.email ?? "Admin"}
      loginPath="/admin/login"
      nav={nav}
    >
      {children}
    </AppShell>
  );
}
