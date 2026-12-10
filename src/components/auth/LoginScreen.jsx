"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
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

function EnvelopeIcon() {
  return (
    <svg
      viewBox="0 0 17 16"
      aria-hidden="true"
      width="28"
      height="26.35"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinejoin="miter"
    >
      <rect x="0.8" y="0.8" width="15.4" height="11.6" />
      <path d="M0.8 1.4 8.5 7.3l7.7-5.9" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x="4" y="10" width="16" height="11" rx="2" />
      <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      <path d="M12 14v3" />
    </svg>
  );
}

function VisibilityIcon({ visible }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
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

function AsteriskIcon() {
  return (
    <svg
      viewBox="0 0 10 10"
      aria-hidden="true"
      width="10"
      height="10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="butt"
    >
      <path d="M5 0.4v9.2M0.6 2.9l8.8 4.2M9.4 2.9 0.6 7.1" />
    </svg>
  );
}

function ArrowUpRightIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="square"
      strokeLinejoin="miter"
    >
      <path d="M1.6 14.4 13.2 2.8M6.4 2.8h6.8v6.8" />
    </svg>
  );
}

/* Keeps the artboard proportional on every viewport. The artboard is
   authored at the reference size (1887 x 866) and scaled uniformly. */
function useArtboardScale() {
  useEffect(() => {
    const root = document.documentElement;
    const update = () => {
      const width = window.innerWidth;
      if (width <= 860) {
        root.style.setProperty("--auth-scale", "1");
        root.style.setProperty("--auth-offset-y", "0px");
        return;
      }
      const scale = width / 1887;
      const offsetY = Math.max(0, (window.innerHeight - 866 * scale) / 2);
      root.style.setProperty("--auth-scale", String(scale));
      root.style.setProperty("--auth-offset-y", `${offsetY}px`);
    };

    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);
}

export default function LoginScreen() {
  const emailId = useId();
  const passwordId = useId();
  const [tab, setTab] = useState("signin");
  const [showPassword, setShowPassword] = useState(false);

  const isSignIn = tab === "signin";

  useArtboardScale();

  return (
    <div className="auth-page">
      <div className="auth-split">
        <section className="auth-visual" aria-hidden="true">
          <div className="auth-visual-brand">
            <span className="auth-brand">
              <span className="auth-brand-mark">
                <span className="auth-brand-mark-glyph">C</span>
              </span>
              <span className="auth-brand-word">
                CRYPTO<i>.</i>
              </span>
            </span>
          </div>

          <div className="auth-visual-stage">
            <div className="auth-rings">
              <span className="auth-ring auth-ring-outer" />
              <span className="auth-ring auth-ring-inner" />
            </div>
            <div className="auth-monogram">
              <span className="auth-monogram-glyph">C</span>
            </div>
          </div>

          <p className="auth-visual-caption">Digital asset intelligence</p>

          <div className="auth-visual-footer">
            <span>Built for the next move.</span>
            <span>01 / 03</span>
          </div>
        </section>

        <section className="auth-panel">
          <div className="auth-panel-inner">
            <div className="auth-panel-topline">
              <span className="auth-secure">
                <AsteriskIcon />
                Secure access
              </span>
            </div>

            <h1 className="auth-title">Sign in to Crypto</h1>
            <p className="auth-subtitle">
              Access your workspace and stay ahead of the market.
            </p>

            <button type="button" className="auth-google">
              <GoogleGlyph />
              Continue with Google
            </button>

            <div className="auth-divider">
              <span>or continue with email</span>
            </div>

            <div className="auth-segmented" role="tablist" aria-label="Account access">
              <button
                type="button"
                role="tab"
                aria-selected={isSignIn}
                onClick={() => setTab("signin")}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={!isSignIn}
                onClick={() => setTab("signup")}
              >
                Create account
              </button>
            </div>

            <form
              className="auth-form"
              onSubmit={(event) => event.preventDefault()}
              noValidate
            >
              <div className="auth-field">
                <div className="auth-field-head">
                  <label className="auth-label" htmlFor={emailId}>
                    Email address
                  </label>
                </div>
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
                  />
                </div>
              </div>

              <div className="auth-field auth-field-password">
                <div className="auth-field-head">
                  <label className="auth-label" htmlFor={passwordId}>
                    Password
                  </label>
                </div>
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
                <div className="auth-field-foot">
                  <Link className="auth-forgot" href="/login">
                    Forgot password?
                  </Link>
                </div>
              </div>

              <button type="submit" className="auth-submit">
                {isSignIn ? "Sign in" : "Create account"}
                <ArrowUpRightIcon />
              </button>
            </form>

            <p className="auth-signup">
              {isSignIn ? "New to Crypto?" : "Already have an account?"}
              <Link href="/login">{isSignIn ? "Create an account" : "Sign in"}</Link>
            </p>
          </div>

          <div className="auth-legal">
            <span>© 2026 Crypto</span>
            <span>
              <a href="#privacy">Privacy</a>
              <i aria-hidden="true">·</i>
              <a href="#help">Help</a>
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
