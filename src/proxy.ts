import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv, hasSupabaseEnv } from "@/lib/supabase/env";

/** Keep the auth cookies for 30 days so a sign-in survives browser restarts. */
const SESSION_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function redirectWithCookies(
  request: NextRequest,
  response: NextResponse,
  pathname: string,
  params: Record<string, string | undefined> = {},
) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";

  Object.entries(params).forEach(([key, value]) => {
    if (value) url.searchParams.set(key, value);
  });

  const redirectResponse = NextResponse.redirect(url);
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });

  return redirectResponse;
}

/** A stale session keeps its cookie. Use it to show "session expired". */
function hasAuthCookie(request: NextRequest) {
  return request.cookies
    .getAll()
    .some((cookie) => cookie.name.includes("-auth-token"));
}

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  if (!hasSupabaseEnv()) {
    // Keep the frontend usable while the project is not yet configured.
    console.warn(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local.",
    );
    return response;
  }

  let env: ReturnType<typeof getSupabaseEnv>;
  try {
    env = getSupabaseEnv();
  } catch (error) {
    console.warn(
      error instanceof Error
        ? error.message
        : "Supabase configuration is invalid. Check .env.local.",
    );
    return response;
  }

  const supabase = createServerClient(env.url, env.publishableKey, {
    cookieOptions: {
      path: "/",
      sameSite: "lax",
      maxAge: SESSION_COOKIE_MAX_AGE,
    },
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, {
            ...options,
            maxAge: SESSION_COOKIE_MAX_AGE,
          });
        });

        Object.entries(headers).forEach(([key, value]) => {
          response.headers.set(key, value);
        });
      },
    },
  });

  // Refresh an expiring session before the response is committed. This runs
  // on every page view so the refresh token stays fresh during long sessions.
  let user: User | null = null;
  try {
    const {
      data: { user: currentUser },
    } = await supabase.auth.getUser();
    user = currentUser;
  } catch (error) {
    console.error(
      "[supabase] Session refresh failed:",
      error instanceof Error ? error.message : "Unknown error",
    );
  }

  const pathname = request.nextUrl.pathname;
  const isProtected =
    pathname.startsWith("/dashboard") || pathname.startsWith("/admin");
  // /reset-password must stay reachable while the recovery link session is
  // active, so it is not treated as a guest-only page.
  const isAuthEntry = pathname === "/login" || pathname === "/register";

  if (!user && isProtected) {
    const next =
      pathname === "/" ? undefined : `${pathname}${request.nextUrl.search}`;
    return redirectWithCookies(request, response, "/login", {
      reason: hasAuthCookie(request) ? "expired" : undefined,
      next,
    });
  }

  if (user && isAuthEntry) {
    const role =
      user.app_metadata?.role === "admin" ? "/admin" : "/dashboard";
    return redirectWithCookies(request, response, role);
  }

  return response;
}

export const config = {
  matcher: [
    // Run on every page and route handler so the session is refreshed on each
    // visit, not only on dashboard and admin pages.
    "/((?!_next/|favicon.ico|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|txt|xml|woff2?)$).*)",
  ],
};
