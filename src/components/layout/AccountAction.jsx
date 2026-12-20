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
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="6" r="3.5" />
      <path d="M2.5 19.5c.7-3.7 2.9-5.5 6.7-5.5h3.2M2.5 19.5h10.2" />
      <path d="M10.5 11.5h10m-3.5-3.5 3.5 3.5-3.5 3.5" />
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
