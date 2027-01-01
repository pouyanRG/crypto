export const DEFAULT_AUTH_REDIRECT = "/";
export const EMAIL_VERIFICATION_MESSAGE =
  "Please verify your email address before signing in.";

/** Allow only same-origin, relative application paths after authentication. */
export function safeAuthRedirect(value, fallback = DEFAULT_AUTH_REDIRECT) {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.includes("\\")) return fallback;
  if (/[\r\n\u0000-\u001f]/.test(value)) return fallback;

  try {
    const url = new URL(value, "https://crypto.local");
    if (url.origin !== "https://crypto.local") return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function authCallbackUrl(origin) {
  // Do not add query parameters here: Supabase redirect allowlist entries are
  // matched against the complete URL, and an exact callback is easiest to
  // configure in both production and preview environments.
  return new URL("/auth/callback", origin).toString();
}

/**
 * Supabase confirms email/password users with a timestamp. OAuth providers
 * verify their own email identity; an explicitly linked email identity still
 * needs the Supabase confirmation timestamp.
 */
export function hasVerifiedEmail(user) {
  if (!user) return false;
  if (user.email_confirmed_at || user.confirmed_at) return true;

  const provider = user.app_metadata?.provider;
  const providers = Array.isArray(user.app_metadata?.providers)
    ? user.app_metadata.providers
    : [];
  const isOAuth = Boolean(
    provider && provider !== "email" && provider !== "phone",
  );

  return isOAuth && !providers.includes("email");
}

/** The project can be configured for either 6 or 8 digits. */
export function isOtpCode(value) {
  return /^(?:\d{6}|\d{8})$/.test(value);
}

export function isAuthCodeExpiredError(error) {
  const code = typeof error?.code === "string" ? error.code : "";
  const message =
    typeof error === "string"
      ? error
      : typeof error?.message === "string"
        ? error.message
        : "";
  const normalized = `${code} ${message}`.toLowerCase();

  return (
    normalized.includes("otp_expired") ||
    normalized.includes("otp expired") ||
    normalized.includes("code expired") ||
    normalized.includes("token expired") ||
    normalized.includes("token has expired") ||
    normalized.includes("expired or is invalid") ||
    normalized.includes("invalid or has expired") ||
    normalized.includes("already used") ||
    normalized.includes("invalid otp")
  );
}

export function isEmailConfirmationError(error) {
  const code = typeof error?.code === "string" ? error.code : "";
  const message =
    typeof error === "string"
      ? error
      : typeof error?.message === "string"
        ? error.message
        : "";
  const normalized = `${code} ${message}`.toLowerCase();
  return (
    normalized.includes("email_not_confirmed") ||
    normalized.includes("email not confirmed") ||
    normalized.includes("verify your email")
  );
}

/** Map provider errors to concise messages without exposing credentials. */
export function getAuthErrorMessage(error) {
  const message =
    typeof error === "string"
      ? error
      : typeof error?.message === "string"
        ? error.message
        : "";
  const normalized = message.toLowerCase();

  if (isAuthCodeExpiredError(error)) {
    return "This code is invalid or has expired. Request a new code.";
  }
  if (!message && isEmailConfirmationError(error)) {
    return EMAIL_VERIFICATION_MESSAGE;
  }
  if (!message || normalized.includes("not configured")) {
    return message || "Authentication is unavailable. Please try again.";
  }
  if (normalized.includes("email not confirmed")) {
    return "Please confirm your email address before signing in.";
  }
  if (isEmailConfirmationError(error)) {
    return EMAIL_VERIFICATION_MESSAGE;
  }
  if (normalized.includes("invalid login credentials")) {
    return "Invalid email or password.";
  }
  if (normalized.includes("user already registered")) {
    return "An account with this email already exists.";
  }
  if (normalized.includes("password") && normalized.includes("at least")) {
    return "Password must be at least 6 characters.";
  }
  if (
    normalized.includes("provider is not enabled") ||
    normalized.includes("unsupported provider")
  ) {
    return "Google sign-in is not enabled for this project.";
  }
  if (
    normalized.includes("auth session missing") ||
    normalized.includes("session missing")
  ) {
    return "Your session has expired. Please request a new code or sign in again.";
  }
  if (
    normalized.includes("rate limit") ||
    normalized.includes("too many requests")
  ) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (
    normalized.includes("fetch") ||
    normalized.includes("network") ||
    normalized.includes("failed to fetch")
  ) {
    return "Unable to reach the authentication service. Check your connection and try again.";
  }

  return message || "Authentication failed. Please try again.";
}

export function getAuthQueryError(code) {
  const messages = {
    auth_callback_failed: "We could not complete sign-in. Please try again.",
    auth_not_configured:
      "Authentication is not configured. Add the Supabase URL and publishable key to the environment.",
    auth_session_expired: "Your session has expired. Please sign in again.",
    auth_email_not_verified: EMAIL_VERIFICATION_MESSAGE,
    auth_code_expired:
      "This code is invalid or has expired. Request a new code.",
  };
  return typeof code === "string" ? messages[code] || null : null;
}
