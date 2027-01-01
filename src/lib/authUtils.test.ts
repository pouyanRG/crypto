import { describe, expect, it } from "vitest";
import {
  authCallbackUrl,
  getAuthErrorMessage,
  getAuthQueryError,
  hasVerifiedEmail,
  isAuthCodeExpiredError,
  isOtpCode,
  safeAuthRedirect,
} from "./authUtils";

describe("auth utilities", () => {
  it("allows only local post-auth redirects", () => {
    expect(safeAuthRedirect("/profile?tab=account")).toBe("/profile?tab=account");
    expect(safeAuthRedirect("https://evil.example")).toBe("/");
    expect(safeAuthRedirect("//evil.example")).toBe("/");
    expect(safeAuthRedirect("/\\evil.example")).toBe("/");
  });

  it("builds an exact callback URL for the redirect allowlist", () => {
    expect(authCallbackUrl("https://crypto.example")).toBe(
      "https://crypto.example/auth/callback",
    );
  });

  it("maps common auth failures without changing the provider contract", () => {
    expect(getAuthErrorMessage(new Error("Invalid login credentials"))).toBe(
      "Invalid email or password.",
    );
    expect(getAuthErrorMessage(new Error("Email not confirmed"))).toBe(
      "Please confirm your email address before signing in.",
    );
    expect(getAuthQueryError("auth_callback_failed")).toMatch(/could not complete/);
    expect(getAuthQueryError("unknown")).toBeNull();
  });

  it("accepts only 6 or 8 digit email codes", () => {
    expect(isOtpCode("123456")).toBe(true);
    expect(isOtpCode("12345678")).toBe(true);
    expect(isOtpCode("12345")).toBe(false);
    expect(isOtpCode("1234567")).toBe(false);
    expect(isOtpCode("123456a")).toBe(false);
  });

  it("recognizes expired codes and email verification state", () => {
    expect(
      isAuthCodeExpiredError(new Error("Token has expired or is invalid")),
    ).toBe(true);
    expect(isAuthCodeExpiredError(new Error("Invalid login credentials"))).toBe(
      false,
    );
    expect(
      hasVerifiedEmail({ email_confirmed_at: "2026-01-01T00:00:00Z" }),
    ).toBe(true);
    expect(hasVerifiedEmail({ email_confirmed_at: null })).toBe(false);
    expect(
      hasVerifiedEmail({ app_metadata: { provider: "google" } }),
    ).toBe(true);
  });
});
