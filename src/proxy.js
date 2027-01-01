import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { getSupabaseConfig, supabaseCookieOptions } from "./lib/supabase/config";
import { hasVerifiedEmail } from "./lib/authUtils";

function copyAuthResponse(source, target) {
  source.cookies.getAll().forEach((cookie) => target.cookies.set(cookie));
  ["cache-control", "expires", "pragma"].forEach((name) => {
    const value = source.headers.get(name);
    if (value) target.headers.set(name, value);
  });
}

export async function proxy(request) {
  const config = getSupabaseConfig();
  if (!config) return NextResponse.next();

  let response = NextResponse.next({ request });
  const hadSessionCookie = request.cookies
    .getAll()
    .some(({ name }) => /^sb-.+-auth-token(?:\.|$)/i.test(name));

  const supabase = createServerClient(config.url, config.key, {
    cookieOptions: supabaseCookieOptions,
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        const previousCookies = response.cookies.getAll();
        response = NextResponse.next({ request });
        previousCookies.forEach((cookie) => response.cookies.set(cookie));
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
        Object.entries(headers).forEach(([name, value]) => {
          response.headers.set(name, value);
        });
      },
    },
  });

  let user = null;
  let authError = null;
  try {
    const result = await supabase.auth.getUser();
    user = result.data.user;
    authError = result.error;
  } catch (error) {
    authError = error;
  }

  let emailNotVerified = false;
  if (user && !hasVerifiedEmail(user)) {
    emailNotVerified = true;
    user = null;
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // The local redirect still prevents access to the protected page.
    }
  }

  const authErrorCode =
    typeof authError?.code === "string" ? authError.code : "";
  const shouldReportSessionExpiry = Boolean(
    hadSessionCookie &&
      authErrorCode &&
      !/fetch|network|retryable/i.test(authErrorCode),
  );

  const isProfile =
    request.nextUrl.pathname === "/profile" ||
    request.nextUrl.pathname.startsWith("/profile/");
  if (isProfile) {
    response.headers.set(
      "Cache-Control",
      "private, no-cache, no-store, max-age=0",
    );
  }

  if (isProfile && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "";
    loginUrl.searchParams.set(
      "next",
      `${request.nextUrl.pathname}${request.nextUrl.search}`,
    );
    if (emailNotVerified) {
      loginUrl.searchParams.set("error", "auth_email_not_verified");
    } else if (shouldReportSessionExpiry) {
      loginUrl.searchParams.set("error", "auth_session_expired");
    }

    const redirectResponse = NextResponse.redirect(loginUrl);
    copyAuthResponse(response, redirectResponse);
    return redirectResponse;
  }

  return response;
}

// Auth callback and data APIs manage their own responses. Static assets must
// never be intercepted by session refresh logic.
export const config = {
  matcher: ["/((?!api|auth/callback|_next/static|_next/image|favicon.ico).*)"],
};
