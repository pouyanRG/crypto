"use client";

import Link from "next/link";
import { useAuthUser } from "../../lib/authSession";
import { ACCOUNT_LINK } from "./navLinks";

function ProfileIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="8" r="3.4" />
      <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
    </svg>
  );
}

function SignInIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="10" cy="6.6" r="3.1" />
      <path d="M12 12.1H8.2c-2.6 0-4.4 1.5-4.4 4.2h10.5" />
      <path d="M13.8 12.1h6" />
      <path d="m17.2 9.7 2.6 2.4-2.6 2.4" />
    </svg>
  );
}

/**
 * Mirror of DashboardActionsMenu's 48px circular glass button. It opens the
 * profile (signed in) or
 * the sign-in screen (signed out) — never a menu.
 */
export default function AccountAction() {
  const { user, loading, error } = useAuthUser();

  if (loading) {
    return (
      <span
        className="dashboard-account-action"
        data-state="loading"
        role="status"
        aria-label="Checking sign-in status"
        title="Checking sign-in status"
      >
        <ProfileIcon />
        <span className="sr-only">Checking sign-in status</span>
      </span>
    );
  }

  const signedIn = Boolean(user);
  const target = signedIn ? ACCOUNT_LINK.signedIn : ACCOUNT_LINK.signedOut;
  const statusLabel = signedIn
    ? "Signed in — open your profile"
    : error || target.label;

  return (
    <Link
      href={target.href}
      aria-label={target.label}
      title={statusLabel}
      className="dashboard-account-action"
      data-state={signedIn ? "signed-in" : "signed-out"}
    >
      {signedIn ? (
        <>
          <ProfileIcon />
          <span className="sr-only">Signed in</span>
        </>
      ) : (
        <>
          <SignInIcon />
          <span className="dashboard-account-action-label">Sign in</span>
        </>
      )}
    </Link>
  );
}
