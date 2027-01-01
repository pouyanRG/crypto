"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useAuth } from "../../lib/authContext";
import {
  authCallbackUrl,
  EMAIL_VERIFICATION_MESSAGE,
  getAuthErrorMessage,
  hasVerifiedEmail,
  isEmailConfirmationError,
  isOtpCode,
  safeAuthRedirect,
} from "../../lib/authUtils";
import "./login-screen.css";

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.57 5.57 0 0 1-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29a7.2 7.2 0 0 1 0-4.58V6.62H1.29a11.99 11.99 0 0 0 0 10.76l3.98-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.29 6.62l3.98 3.09C6.22 6.86 8.87 4.75 12 4.75Z"
      />
    </svg>
  );
}

/* Email + lock icons share one stroke set: 24 viewBox, 1.6 stroke,
   round caps/joins, rendered at 20 x 20. */
function EnvelopeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3.6 7.2 12 12.8l8.4-5.6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <path d="M12 14v3" />
    </svg>
  );
}

function VisibilityIcon({ visible }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {visible ? (
        <>
          <path d="M3 3l18 18" />
          <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
          <path d="M9.9 5.2A10.8 10.8 0 0 1 12 5c5.2 0 8.7 4.8 9.5 6-.3.5-1.2 1.8-2.8 3" />
          <path d="M6.2 6.2C3.9 7.6 2.7 9.6 2.5 11c.8 1.2 4.3 6 9.5 6 1 0 2-.2 2.9-.5" />
        </>
      ) : (
        <>
          <path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
          <circle cx="12" cy="12" r="2.5" />
        </>
      )}
    </svg>
  );
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INITIAL_MODES = new Set(["signin", "signup", "forgot"]);

export default function LoginScreen({
  initialNext = "/",
  initialError = null,
  initialMode = "signin",
  initialRecovery = false,
  initialVerified = false,
}) {
  const emailId = useId();
  const passwordId = useId();
  const codeId = useId();
  const startingMode = initialError
    ? "signin"
    : initialRecovery
      ? "reset-password"
      : initialVerified
        ? "signup-success"
        : INITIAL_MODES.has(initialMode)
          ? initialMode
          : "signin";
  const [mode, setMode] = useState(startingMode);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [pendingEmail, setPendingEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [recoveryVerified, setRecoveryVerified] = useState(initialRecovery);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState(
    initialError
      ? { type: "error", message: initialError }
      : initialRecovery
        ? {
            type: "success",
            message: "Your recovery link is verified. Choose a new password.",
          }
        : initialVerified
          ? {
              type: "success",
              message: "Email verified successfully. Your account is ready.",
            }
          : null,
  );
  const {
    error: authError,
    signInWithPassword,
    signUp,
    signInWithOAuth,
    signOut,
    verifyOtp,
    resetPasswordForEmail,
    updateUser,
    resend,
  } = useAuth();

  const isSignIn = mode === "signin";
  const isSignUp = mode === "signup";
  const isSignupVerify = mode === "signup-verify";
  const isForgot = mode === "forgot";
  const isRecovery = mode === "forgot-verify";
  const isResetPassword = mode === "reset-password";
  const isSuccess = mode === "signup-success" || mode === "recovery-success";
  const showGoogle = isSignIn || isSignUp;
  const busy = pending;
  const displayEmail = pendingEmail || email;
  const visibleStatus =
    status ?? (authError ? { type: "error", message: authError } : null);

  const copy = {
    signin: {
      title: "Sign in to Crypto",
      subtitle: "Access your workspace and stay ahead of the market.",
    },
    signup: {
      title: "Create account",
      subtitle: "Access your workspace and stay ahead of the market.",
    },
    "signup-verify": {
      title: "Verify your email",
      subtitle: `Enter the 6 or 8 digit code sent to ${displayEmail}.`,
    },
    forgot: {
      title: "Reset your password",
      subtitle: "Enter your email and we will send a recovery code.",
    },
    "forgot-verify": {
      title: "Reset your password",
      subtitle: recoveryVerified
        ? "Code verified. Enter your new password."
        : `Enter the recovery code sent to ${displayEmail}.`,
    },
    "reset-password": {
      title: "Choose a new password",
      subtitle: "Your recovery link is verified. Choose a new password.",
    },
    "signup-success": {
      title: "Email verified",
      subtitle: "Your account has been verified successfully.",
    },
    "recovery-success": {
      title: "Password updated",
      subtitle: "Your new password is ready to use.",
    },
  }[mode] ?? {
    title: "Sign in to Crypto",
    subtitle: "Access your workspace and stay ahead of the market.",
  };

  function changeMode(nextMode) {
    setMode(nextMode);
    setPassword("");
    setCode("");
    setShowPassword(false);
    setRecoveryVerified(false);
    setStatus(null);
    if ((nextMode === "signup" || nextMode === "forgot") && pendingEmail) {
      setEmail(pendingEmail);
    }
  }

  function redirectAfterAuth() {
    if (typeof window !== "undefined") {
      window.location.assign(safeAuthRedirect(initialNext));
    }
  }

  function callbackUrl() {
    // Keep the provider-facing URL exact so it matches a single Supabase
    // Redirect URLs allowlist entry.
    return authCallbackUrl(window.location.origin);
  }

  function showError(error) {
    setStatus({ type: "error", message: getAuthErrorMessage(error) });
  }

  async function handleCredentials() {
    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      setStatus({ type: "error", message: "Enter your email and password." });
      return;
    }
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setStatus({ type: "error", message: "Enter a valid email address." });
      return;
    }
    if (isSignUp && password.length < 6) {
      setStatus({
        type: "error",
        message: "Password must be at least 6 characters.",
      });
      return;
    }

    setPending(true);
    setStatus(null);

    try {
      if (isSignUp) {
        const result = await signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: callbackUrl() },
        });
        if (result?.error) {
          showError(result.error);
          return;
        }

        const signupUser =
          result?.data?.user ?? result?.data?.session?.user ?? null;
        if (result?.data?.session) {
          // Never leave an autoconfirmed session without completing OTP.
          await signOut({ scope: "local" });
          if (hasVerifiedEmail(signupUser)) {
            setStatus({
              type: "error",
              message:
                "Email confirmation must be enabled in Supabase to use OTP sign-up.",
            });
            return;
          }
        }

        setPendingEmail(normalizedEmail);
        setEmail(normalizedEmail);
        setPassword("");
        setMode("signup-verify");
        setStatus({
          type: "success",
          message: `Check your email for a 6 or 8 digit code sent to ${normalizedEmail}.`,
        });
        return;
      }

      const result = await signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (result?.error) {
        if (isEmailConfirmationError(result.error)) {
          setPendingEmail(normalizedEmail);
          setEmail(normalizedEmail);
          setPassword("");
          setMode("signup-verify");
        }
        showError(result.error);
        return;
      }

      const loggedInUser =
        result?.data?.user ?? result?.data?.session?.user ?? null;
      if (!result?.data?.session) {
        setStatus({
          type: "error",
          message: "Sign in could not be completed. Please try again.",
        });
        return;
      }
      if (!hasVerifiedEmail(loggedInUser)) {
        await signOut({ scope: "local" });
        setPendingEmail(normalizedEmail);
        setEmail(normalizedEmail);
        setPassword("");
        setMode("signup-verify");
        setStatus({ type: "error", message: EMAIL_VERIFICATION_MESSAGE });
        return;
      }

      redirectAfterAuth();
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  async function handleForgot() {
    const normalizedEmail = email.trim();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setStatus({ type: "error", message: "Enter a valid email address." });
      return;
    }

    setPending(true);
    setStatus(null);
    try {
      const result = await resetPasswordForEmail(normalizedEmail, {
        redirectTo: callbackUrl(),
      });
      if (result?.error) {
        showError(result.error);
        return;
      }

      setPendingEmail(normalizedEmail);
      setEmail(normalizedEmail);
      setCode("");
      setPassword("");
      setRecoveryVerified(false);
      setMode("forgot-verify");
      setStatus({
        type: "success",
        message: `If an account exists for ${normalizedEmail}, a recovery code has been sent.`,
      });
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  async function handleVerifySignup() {
    const normalizedEmail = (pendingEmail || email).trim();
    const normalizedCode = code.trim();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setStatus({ type: "error", message: "Enter a valid email address." });
      return;
    }
    if (!isOtpCode(normalizedCode)) {
      setStatus({
        type: "error",
        message: "Enter the 6 or 8 digit code from your email.",
      });
      return;
    }

    setPending(true);
    setStatus(null);
    try {
      const result = await verifyOtp({
        email: normalizedEmail,
        token: normalizedCode,
        type: "email",
      });
      if (result?.error) {
        showError(result.error);
        return;
      }

      const verifiedUser =
        result?.data?.user ?? result?.data?.session?.user ?? null;
      if (!hasVerifiedEmail(verifiedUser)) {
        if (result?.data?.session) await signOut({ scope: "local" });
        setStatus({ type: "error", message: EMAIL_VERIFICATION_MESSAGE });
        return;
      }

      setCode("");
      if (!result?.data?.session) {
        setPassword("");
        setMode("signin");
        setStatus({
          type: "success",
          message: "Email verified successfully. You can now sign in.",
        });
        return;
      }

      setMode("signup-success");
      setStatus({
        type: "success",
        message: "Email verified successfully. Your account is ready.",
      });
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  async function handleRecovery() {
    const isLinkRecovery = mode === "reset-password";
    const normalizedEmail = (pendingEmail || email).trim();
    const normalizedCode = code.trim();
    if (!isLinkRecovery && !EMAIL_PATTERN.test(normalizedEmail)) {
      setStatus({ type: "error", message: "Enter a valid email address." });
      return;
    }
    if (!isLinkRecovery && !recoveryVerified && !isOtpCode(normalizedCode)) {
      setStatus({
        type: "error",
        message: "Enter the 6 or 8 digit recovery code from your email.",
      });
      return;
    }
    if (password.length < 6) {
      setStatus({
        type: "error",
        message: "Password must be at least 6 characters.",
      });
      return;
    }

    setPending(true);
    setStatus(null);
    try {
      if (!recoveryVerified) {
        const verification = await verifyOtp({
          email: normalizedEmail,
          token: normalizedCode,
          type: "recovery",
        });
        if (verification?.error) {
          showError(verification.error);
          return;
        }

        const recoveryUser =
          verification?.data?.user ??
          verification?.data?.session?.user ??
          null;
        if (!hasVerifiedEmail(recoveryUser)) {
          if (verification?.data?.session)
            await signOut({ scope: "local" });
          setStatus({ type: "error", message: EMAIL_VERIFICATION_MESSAGE });
          return;
        }
        // Remember verification so a password update error does not consume
        // the one-time code a second time.
        setRecoveryVerified(true);
      }

      const result = await updateUser({ password });
      if (result?.error) {
        showError(result.error);
        return;
      }

      setPassword("");
      setCode("");
      setMode("recovery-success");
      setStatus({
        type: "success",
        message: "Password updated successfully. You can continue to Crypto.",
      });
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  async function handleResend() {
    const targetEmail = (pendingEmail || email).trim();
    if (!targetEmail) {
      setStatus({ type: "error", message: "Enter your email address first." });
      return;
    }

    setPending(true);
    setStatus(null);
    try {
      const result =
        mode === "forgot-verify"
          ? await resetPasswordForEmail(targetEmail, {
              redirectTo: callbackUrl(),
            })
          : await resend({
              type: "signup",
              email: targetEmail,
              options: { emailRedirectTo: callbackUrl() },
            });
      if (result?.error) {
        showError(result.error);
        return;
      }

      setCode("");
      setPassword("");
      setRecoveryVerified(false);
      setStatus({
        type: "success",
        message: "A new code has been sent to your email.",
      });
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  async function handleGoogleSignIn() {
    if (busy) return;
    setPending(true);
    setStatus(null);

    try {
      const { error } = await signInWithOAuth({
        provider: "google",
        options: { redirectTo: callbackUrl() },
      });
      if (error) showError(error);
    } catch (error) {
      showError(error);
    } finally {
      setPending(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    if (mode === "signup-verify") return handleVerifySignup();
    if (mode === "forgot") return handleForgot();
    if (mode === "forgot-verify" || mode === "reset-password") {
      return handleRecovery();
    }
    return handleCredentials();
  }

  function renderEmailField(readOnly = false) {
    return (
      <div className="auth-field">
        <label className="auth-label" htmlFor={emailId}>
          Email address
        </label>
        <div className="auth-control">
          <span className="auth-control-icon">
            <EnvelopeIcon />
          </span>
          <input
            id={emailId}
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            readOnly={readOnly}
            onChange={(event) => {
              setEmail(event.target.value);
              setStatus(null);
            }}
            required
          />
        </div>
      </div>
    );
  }

  function renderPasswordField(label = "Password") {
    const isNewPassword = label === "New password" || isSignUp;
    return (
      <div className="auth-field">
        <label className="auth-label" htmlFor={passwordId}>
          {label}
        </label>
        <div className="auth-control">
          <span className="auth-control-icon">
            <LockIcon />
          </span>
          <input
            id={passwordId}
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete={isNewPassword ? "new-password" : "current-password"}
            placeholder={isNewPassword ? "Enter your new password" : "Enter your password"}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setStatus(null);
            }}
            required
            minLength={isNewPassword ? 6 : undefined}
          />
          <button
            type="button"
            className="auth-control-trailing"
            onClick={() => setShowPassword((value) => !value)}
            aria-pressed={showPassword}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            <VisibilityIcon visible={showPassword} />
            <span>{showPassword ? "Hide" : "Show"}</span>
          </button>
        </div>
        {isSignIn && (
          <div className="auth-field-foot">
            <Link
              className="auth-forgot"
              href="/login?mode=forgot"
              onClick={(event) => {
                event.preventDefault();
                changeMode("forgot");
              }}
            >
              Forgot password?
            </Link>
          </div>
        )}
      </div>
    );
  }

  function renderCodeField(readOnly = false) {
    return (
      <div className="auth-field">
        <label className="auth-label" htmlFor={codeId}>
          Verification code
        </label>
        <div className="auth-control">
          <span className="auth-control-icon">
            <LockIcon />
          </span>
          <input
            id={codeId}
            type="text"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]*"
            maxLength={8}
            placeholder="6 or 8 digit code"
            value={code}
            readOnly={readOnly}
            onChange={(event) => {
              setCode(event.target.value.replace(/\s/g, ""));
              setRecoveryVerified(false);
              setStatus(null);
            }}
            required
          />
        </div>
      </div>
    );
  }

  let submitLabel = "Sign in";
  let pendingLabel = "Signing in…";
  if (isSignUp) {
    submitLabel = "Create account";
    pendingLabel = "Creating account…";
  } else if (isSignupVerify) {
    submitLabel = "Verify email";
    pendingLabel = "Verifying…";
  } else if (isForgot) {
    submitLabel = "Send recovery code";
    pendingLabel = "Sending code…";
  } else if (isRecovery) {
    submitLabel = recoveryVerified ? "Update password" : "Verify code";
    pendingLabel = recoveryVerified ? "Updating password…" : "Verifying…";
  } else if (isResetPassword) {
    submitLabel = "Update password";
    pendingLabel = "Updating password…";
  }

  let footer;
  if (isSignIn) {
    footer = (
      <p className="auth-signup">
        New to Crypto?
        <button
          type="button"
          className="auth-mode-link"
          onClick={() => changeMode("signup")}
        >
          Create an account
        </button>
      </p>
    );
  } else if (isSignUp || isForgot) {
    footer = (
      <p className="auth-signup">
        {isSignUp ? "Already have an account?" : "Remembered your password?"}
        <button
          type="button"
          className="auth-mode-link"
          onClick={() => changeMode("signin")}
        >
          Sign in
        </button>
      </p>
    );
  } else if (isSignupVerify || isRecovery) {
    footer = (
      <p className="auth-signup">
        <button
          type="button"
          className="auth-mode-link"
          onClick={handleResend}
          disabled={busy}
        >
          Resend code
        </button>
        <button
          type="button"
          className="auth-mode-link"
          onClick={() => changeMode("signin")}
          disabled={busy}
        >
          Back to sign in
        </button>
      </p>
    );
  } else if (isResetPassword) {
    footer = (
      <p className="auth-signup">
        Need a new code?
        <button
          type="button"
          className="auth-mode-link"
          onClick={() => changeMode("forgot")}
        >
          Start over
        </button>
      </p>
    );
  } else if (isSuccess) {
    footer = (
      <p className="auth-signup">
        <button
          type="button"
          className="auth-mode-link"
          onClick={() => changeMode("signin")}
        >
          Back to sign in
        </button>
      </p>
    );
  }

  return (
    <div className="auth-page">
      <main className="auth-container">
        <div className="auth-main">
          <h1 className="auth-title">{copy.title}</h1>
          <p className="auth-subtitle">{copy.subtitle}</p>

          {showGoogle && (
            <>
              <button
                type="button"
                className="auth-google"
                onClick={handleGoogleSignIn}
                disabled={busy}
                aria-busy={pending ? "true" : undefined}
              >
                <GoogleGlyph />
                Continue with Google
              </button>

              <div className="auth-divider">
                <span>or continue with email</span>
              </div>
            </>
          )}

          {isSuccess ? (
            <button
              type="button"
              className="auth-submit"
              onClick={redirectAfterAuth}
            >
              Continue to Crypto
            </button>
          ) : (
            <form
              className="auth-form"
              onSubmit={handleSubmit}
              aria-busy={pending ? "true" : undefined}
              noValidate
            >
              {(isSignIn ||
                isSignUp ||
                isForgot ||
                isSignupVerify ||
                isRecovery) &&
                renderEmailField(isSignupVerify || isRecovery)}
              {(isSignIn || isSignUp) && renderPasswordField()}
              {isSignupVerify && renderCodeField()}
              {isRecovery && (
                <>
                  {renderCodeField(recoveryVerified)}
                  {renderPasswordField("New password")}
                </>
              )}
              {isResetPassword && renderPasswordField("New password")}

              <button
                type="submit"
                className="auth-submit"
                disabled={busy}
                aria-busy={pending ? "true" : undefined}
              >
                {pending ? pendingLabel : submitLabel}
              </button>
            </form>
          )}

          {visibleStatus && (
            <p
              className="auth-subtitle"
              role={visibleStatus.type === "error" ? "alert" : "status"}
            >
              {visibleStatus.message}
            </p>
          )}

          {footer}
        </div>

        <footer className="auth-legal">
          <span>© 2026 Crypto</span>
          <span className="auth-legal-links">
            <a href="#privacy">Privacy</a> <i aria-hidden="true">·</i>{" "}
            <a href="#help">Help</a>
          </span>
        </footer>
      </main>
    </div>
  );
}
