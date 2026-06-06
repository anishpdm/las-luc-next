"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Icon } from "./icons";

export function Topbar({
  heading,
  userName,
  loginPath,
}: {
  heading: string;
  userName: string;
  loginPath: string;
}) {
  const router = useRouter();

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace(loginPath);
    router.refresh();
  }

  const initials = userName
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-4 border-b border-slate-200 bg-white/80 px-6 backdrop-blur">
      <h1 className="text-lg font-semibold text-slate-900">{heading}</h1>
      <div className="ml-auto flex items-center gap-3">
        <button className="rounded-xl p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-600">
          <Icon.bell />
        </button>
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 py-1 pl-1 pr-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-semibold text-white">
            {initials || "U"}
          </span>
          <span className="hidden text-sm font-medium text-slate-700 sm:block">
            {userName}
          </span>
        </div>
        <button
          onClick={logout}
          className="btn-secondary px-3 py-2"
          title="Sign out"
        >
          <Icon.logout className="h-4 w-4" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}
