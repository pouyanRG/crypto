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
      viewBox="0 0 48 48"
      aria-hidden="true"
      className="size-6"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="15" cy="11" r="6" />
      <path d="M3 40c1.5-7 5.5-10 13-10h6M3 40h20" />
      <path d="M19 23h22m-8-8 8 8-8 8" />
    </svg>
  );
}

/**
 * Mirror of DashboardActionsMenu's 48px circular glass button. It opens the
 * profile (signed in) or
 * the sign-in screen (signed out) — never a menu.
 */
export default function AccountAction() {
  const { user } = useAuthUser();
  const signedIn = Boolean(user);
  const target = signedIn ? ACCOUNT_LINK.signedIn : ACCOUNT_LINK.signedOut;

  return (
    <Link
      href={target.href}
      aria-label={target.label}
      title={target.label}
      className="dashboard-account-action"
      data-state={signedIn ? "signed-in" : "signed-out"}
    >
      {signedIn ? <ProfileIcon /> : <><SignInIcon /><span className="dashboard-account-action-label">Sign in</span></>}
    </Link>
  );
}
