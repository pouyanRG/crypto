"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./AuthContext";

export default function SignOutButton() {
  const router = useRouter();
  const { supabase, error: authError } = useAuth();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  const handleSignOut = async () => {
    if (pending) return;
    setError(null);

    if (!supabase) {
      setError(
        authError ||
          "Authentication is not configured. Add the Supabase environment variables and try again.",
      );
      return;
    }

    setPending(true);
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setError(signOutError.message);
        return;
      }

      router.replace("/login");
      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to sign out. Please try again.",
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col items-start gap-3">
      {error && (
        <p className="text-sm text-[var(--color-text-primary)]" role="alert">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={handleSignOut}
        disabled={pending}
        className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-glass)] px-4 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}
