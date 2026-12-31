"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getSafeRedirectPath } from "../../lib/authRedirect";
import { useAuth } from "./AuthContext";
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

/** @param {{ initialError?: string | null, next?: string }} props */
export default function LoginScreen({ initialError = null, next = "/" }) {
  const router = useRouter();
  const { supabase, loading: authLoading, error: authError } = useAuth();
  const emailId = useId();
  const passwordId = useId();
  const [mode, setMode] = useState("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(initialError);
  const [notice, setNotice] = useState(null);

  const isSignIn = mode === "signin";
  const destination = getSafeRedirectPath(next);
  const busy = submitting || authLoading;
  const displayedError = error || authError;

  const getCallbackUrl = () => {
    const url = new URL("/auth/callback", window.location.origin);
    url.searchParams.set("next", destination);
    return url.toString();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;

    setError(null);
    setNotice(null);

    const normalizedEmail = email.trim();
    if (!normalizedEmail || !password) {
      setError("Enter your email address and password.");
      return;
    }
    if (!isSignIn && password.length < 8) {
      setError("Your password must be at least 8 characters long.");
      return;
    }
    if (!supabase) {
      setError(
        authError ||
          "Authentication is not configured. Add the Supabase environment variables and try again.",
      );
      return;
    }

    setSubmitting(true);
    try {
      if (isSignIn) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        router.push(destination);
        router.refresh();
      } else {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: { emailRedirectTo: getCallbackUrl() },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        if (data.session) {
          // Some projects have email confirmation disabled. In that case the
          // sign-up response already contains a session.
          router.push(destination);
          router.refresh();
        } else {
          setNotice(
            "Check your email to confirm your account, then sign in with your new password.",
          );
        }
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (busy) return;
    setError(null);
    setNotice(null);

    if (!supabase) {
      setError(
        authError ||
          "Authentication is not configured. Add the Supabase environment variables and try again.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const { data, error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: getCallbackUrl(), skipBrowserRedirect: true },
      });

      if (oauthError) {
        setError(oauthError.message);
      } else if (data.url) {
        window.location.assign(data.url);
      }
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to start Google sign-in. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = () => {
    setMode(isSignIn ? "signup" : "signin");
    setPassword("");
    setError(null);
    setNotice(null);
  };

  return (
    <div className="auth-page">
      <main className="auth-container">
        <div className="auth-main">
          <h1 className="auth-title">
            {isSignIn ? "Sign in to Crypto" : "Create account"}
          </h1>
          <p className="auth-subtitle">
            Access your workspace and stay ahead of the market.
          </p>

          <button
            type="button"
            className="auth-google"
            onClick={handleGoogleSignIn}
            disabled={busy}
          >
            <GoogleGlyph />
            Continue with Google
          </button>

          <div className="auth-divider">
            <span>or continue with email</span>
          </div>

          <form
            className="auth-form"
            onSubmit={handleSubmit}
            noValidate
            aria-busy={submitting}
          >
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
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>
            </div>

            <div className="auth-field">
              <label className="auth-label" htmlFor={passwordId}>
                Password
              </label>
              <div className="auth-control">
                <span className="auth-control-icon">
                  <LockIcon />
                </span>
                <input
                  id={passwordId}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete={isSignIn ? "current-password" : "new-password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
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
                  <Link className="auth-forgot" href="/login">
                    Forgot password?
                  </Link>
                </div>
              )}
            </div>

            {displayedError && (
              <p className="auth-message auth-message-error" role="alert">
                {displayedError}
              </p>
            )}
            {notice && (
              <p className="auth-message auth-message-success" role="status">
                {notice}
              </p>
            )}

            <button type="submit" className="auth-submit" disabled={busy}>
              {submitting
                ? isSignIn
                  ? "Signing in…"
                  : "Creating account…"
                : isSignIn
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <p className="auth-signup">
            {isSignIn ? "New to Crypto?" : "Already have an account?"}
            <button
              type="button"
              className="auth-mode-link"
              onClick={switchMode}
              disabled={busy}
            >
              {isSignIn ? "Create an account" : "Sign in"}
            </button>
          </p>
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
