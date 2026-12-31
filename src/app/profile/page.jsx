import Link from "next/link";
import SignOutButton from "../../components/auth/SignOutButton";
import { requireAuthUser } from "../../lib/supabase/auth";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Profile",
  description: "Your Crypto account, watchlist and preferences.",
};

export default async function ProfilePage() {
  const user = await requireAuthUser("/profile");

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col items-start gap-4 px-4 py-16 sm:px-6">
      <p className="text-sm font-semibold tracking-[0.14em] text-[var(--color-text-muted)] uppercase">
        Profile
      </p>
      <h1 className="font-display text-3xl font-bold tracking-[-0.035em] text-[var(--color-text-primary)]">
        Your account
      </h1>
      <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
        Signed in as <span className="font-semibold text-[var(--color-text-primary)]">{user.email || "your account"}</span>.
        Your private account area is available only while this session is active.
      </p>
      <SignOutButton />
      <Link
        href="/"
        className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-glass)] px-4 text-sm font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
      >
        Back to dashboard
      </Link>
    </main>
  );
}
