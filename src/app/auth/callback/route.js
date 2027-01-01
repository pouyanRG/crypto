import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "../../../lib/supabase/server";
import {
  hasVerifiedEmail,
  isAuthCodeExpiredError,
  safeAuthRedirect,
} from "../../../lib/authUtils";

const EMAIL_OTP_TYPES = new Set([
  "signup",
  "email",
  "magiclink",
  "recovery",
  "invite",
  "email_change",
]);

function redirectToLogin(request, next, errorCode) {
  const url = new URL("/login", request.url);
  url.searchParams.set("next", safeAuthRedirect(next));
  if (errorCode) url.searchParams.set("error", errorCode);
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0");
  return response;
}

function destinationAfterAuth(request, next, type) {
  if (type === "recovery" || type === "signup") {
    const url = new URL("/login", request.url);
    url.searchParams.set(type === "recovery" ? "recovery" : "verified", "1");
    if (next !== "/") url.searchParams.set("next", next);
    return url;
  }
  // `email` is also used by magic links, so it must not be presented as a
  // sign-up success screen without an explicit signup type.
  return new URL(next, request.url);
}

export async function GET(request) {
  const url = new URL(request.url);
  const next = safeAuthRedirect(url.searchParams.get("next") ?? "/");
  const code = url.searchParams.get("code");
  const flowId = url.searchParams.get("sb_flow_id");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const canVerifyEmail = Boolean(
    tokenHash && type && EMAIL_OTP_TYPES.has(type),
  );

  if (!code && !canVerifyEmail) {
    return redirectToLogin(request, next, "auth_callback_failed");
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return redirectToLogin(request, next, "auth_not_configured");
    }

    const result = code
      ? flowId
        ? await supabase.auth.exchangeCodeForSession(code, { flowId })
        : await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (result?.error) {
      return redirectToLogin(
        request,
        next,
        isAuthCodeExpiredError(result.error)
          ? "auth_code_expired"
          : "auth_callback_failed",
      );
    }

    const callbackUser =
      result?.data?.user ?? result?.data?.session?.user ?? null;
    if (callbackUser && !hasVerifiedEmail(callbackUser)) {
      try {
        await supabase.auth.signOut({ scope: "local" });
      } catch {
        // Do not redirect with an authenticated session for an unverified user.
      }
      return redirectToLogin(request, next, "auth_email_not_verified");
    }

    const destinationType =
      result?.data?.redirectType === "recovery" ? "recovery" : type;
    const response = NextResponse.redirect(
      destinationAfterAuth(request, next, destinationType),
    );
    response.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0");
    return response;
  } catch (error) {
    return redirectToLogin(
      request,
      next,
      isAuthCodeExpiredError(error)
        ? "auth_code_expired"
        : "auth_callback_failed",
    );
  }
}
