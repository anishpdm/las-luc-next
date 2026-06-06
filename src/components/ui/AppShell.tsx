import { Sidebar, type NavItem } from "./Sidebar";
import { Topbar } from "./Topbar";

export function AppShell({
  title,
  subtitle,
  heading,
  userName,
  loginPath,
  nav,
  children,
}: {
  title: string;
  subtitle: string;
  heading: string;
  userName: string;
  loginPath: string;
  nav: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar title={title} subtitle={subtitle} items={nav} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar heading={heading} userName={userName} loginPath={loginPath} />
        <main className="flex-1 p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
