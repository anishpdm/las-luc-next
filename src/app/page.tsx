import Link from "next/link";

const portals = [
  { href: "/admin/login", title: "Admin", desc: "Full platform administration", icon: "🛡️" },
  { href: "/admin-staff/login", title: "Admin Staff", desc: "Materials & task evaluation", icon: "🧑‍💼" },
  { href: "/college-staff/login", title: "College Staff", desc: "Batches, attendance & performance", icon: "🏫" },
  { href: "/student/login", title: "Student", desc: "Sessions, tasks & materials", icon: "🎓" },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-brand-700 via-brand-600 to-indigo-500">
      <div className="mx-auto flex min-h-screen max-w-5xl flex-col items-center justify-center px-6 py-16">
        <div className="mb-10 text-center text-white">
          <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-3xl backdrop-blur">
            🎓
          </div>
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">LMS Portal</h1>
          <p className="mt-3 text-lg text-brand-100">
            Choose your portal to sign in
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
          {portals.map((p) => (
            <Link
              key={p.href}
              href={p.href}
              className="group card flex items-center gap-4 p-6 transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-2xl">
                {p.icon}
              </span>
              <span>
                <span className="block text-lg font-semibold text-slate-900 group-hover:text-brand-700">
                  {p.title}
                </span>
                <span className="block text-sm text-slate-500">{p.desc}</span>
              </span>
              <span className="ml-auto text-slate-300 transition group-hover:translate-x-1 group-hover:text-brand-500">
                →
              </span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
