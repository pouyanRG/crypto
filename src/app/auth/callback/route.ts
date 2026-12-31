import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { getSafeRedirectPath } from "../../../lib/authRedirect";
import { createSupabaseServerClient } from "../../../lib/supabase/server";

const otpTypes: EmailOtpType[] = [
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
];

function redirectWithError(request: Request, code: string) {
  const url = new URL("/login", request.url);
  url.searchParams.set("error", code);
  return NextResponse.redirect(url);
}

/** Complete email confirmation, magic links, recovery, and OAuth redirects. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = getSafeRedirectPath(url.searchParams.get("next"));

  try {
    const supabase = await createSupabaseServerClient();
    let error: { message: string } | null = null;

    if (code) {
      const result = await supabase.auth.exchangeCodeForSession(code);
      error = result.error;
    } else if (tokenHash && type && otpTypes.includes(type as EmailOtpType)) {
      const result = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type: type as EmailOtpType,
      });
      error = result.error;
    } else {
      return redirectWithError(request, "confirmation");
    }

    if (error) {
      return redirectWithError(request, "confirmation");
    }

    const destination = new URL(next, request.url);
    return NextResponse.redirect(destination);
  } catch {
    return redirectWithError(request, "auth");
  }
}
