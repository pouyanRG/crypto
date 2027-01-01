"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../../lib/authContext";
import { getAuthErrorMessage } from "../../lib/authUtils";
import Button from "../ui/Button";

export default function ProfileClient({ initialUser }) {
  const router = useRouter();
  const { user, loading, signOut } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);
  const redirecting = useRef(false);
  const redirectToLogin = useCallback(() => {
    if (redirecting.current) return;
    redirecting.current = true;
    router.push("/login");
    router.refresh();
  }, [router]);

  // The server-rendered user is useful during hydration, but it must not
  // resurrect a signed-out account after another tab clears the session.
  const currentUser = user ?? (loading === false ? null : initialUser);

  useEffect(() => {
    if (loading === false && !user && initialUser) {
      redirectToLogin();
    }
  }, [initialUser, loading, redirectToLogin, user]);

  async function handleSignOut() {
    if (pending) return;
    setPending(true);
    setError(null);

    try {
      const result = await signOut();
      if (result?.error) {
        setError(getAuthErrorMessage(result.error));
        setPending(false);
        return;
      }

      redirectToLogin();
    } catch (signOutError) {
      setError(getAuthErrorMessage(signOutError));
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-start gap-4 px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold tracking-[0.14em] text-[var(--color-text-muted)] uppercase">
        Profile
      </p>
      <h1 className="font-display text-3xl font-bold tracking-[-0.035em] text-[var(--color-text-primary)]">
        Your profile is coming soon
      </h1>
      <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
        Account details, saved preferences and your holdings overview will live here. In the meantime,
        head back to the dashboard to keep tracking the market.
      </p>
      {currentUser?.email && (
        <p className="text-sm text-[var(--color-text-secondary)]">
          {currentUser.email}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-[var(--color-text-secondary)]">
          {error}
        </p>
      )}
      <Button
        variant="secondary"
        size="lg"
        disabled={pending}
        aria-busy={pending ? "true" : undefined}
        onClick={handleSignOut}
        className="mt-2"
      >
        {pending ? "Signing out…" : "Sign out"}
      </Button>
      <Link
        href="/"
        className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-glass)] px-4 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
      >
        Back to dashboard
      </Link>
    </main>
  );
}
