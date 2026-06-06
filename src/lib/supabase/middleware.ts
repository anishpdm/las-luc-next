import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

type CookieToSet = { name: string; value: string; options?: CookieOptions };

/**
 * Refreshes the Supabase auth session on every request and guards the
 * role-prefixed app sections. Anyone hitting a protected area without a
 * session is redirected to that role's login page.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      db: { schema: "lms" },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  const protectedPrefixes = ["/admin", "/admin-staff", "/college-staff", "/student"];
  const isProtected = protectedPrefixes.some(
    (p) => path === p || path.startsWith(`${p}/`),
  );
  const isLogin = path.endsWith("/login");

  if (isProtected && !isLogin && !user) {
    const section = protectedPrefixes.find((p) => path.startsWith(p)) ?? "/admin";
    const url = request.nextUrl.clone();
    url.pathname = `${section}/login`;
    return NextResponse.redirect(url);
  }

  return response;
}
