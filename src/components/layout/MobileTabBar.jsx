"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import NavIcon from "./NavIcon";
import { MOBILE_NAV_LINKS, isActivePath } from "./navLinks";

export default function MobileTabBar() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreRef = useRef(null);

  const closeMore = useCallback(() => setMoreOpen(false), []);

  useEffect(() => {
    if (!moreOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!moreRef.current?.contains(event.target)) closeMore();
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") closeMore();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeMore, moreOpen]);

  const [prevPathname, setPrevPathname] = useState(pathname);
  if (prevPathname !== pathname) {
    setPrevPathname(pathname);
    setMoreOpen(false);
  }

  const isWatchlistActive = isActivePath(pathname, "/watchlist");

  return (
    <nav aria-label="Mobile navigation" className="mobile-tab-bar fixed inset-x-0 bottom-0 z-40 md:hidden">
      <ul className="mx-auto flex max-w-md items-stretch">
        {MOBILE_NAV_LINKS.map((link) => {
          const isActive = isActivePath(pathname, link.href);

          return (
            <li key={link.href} className="min-w-0 flex-1">
              <Link
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={clsx(
                  "mobile-tab-link flex min-h-18 w-full flex-col items-center justify-center gap-1 px-0.5 py-1 text-center text-[10px] leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-accent-text)]",
                  isActive ? "mobile-tab-link-active font-semibold" : "font-medium",
                )}
              >
                <NavIcon name={link.icon} className="size-5 shrink-0" />
                <span className="line-clamp-2 max-w-full [overflow-wrap:anywhere]">{link.label}</span>
              </Link>
            </li>
          );
        })}

        <li ref={moreRef} className="relative min-w-0 flex-1">
          <button
            type="button"
            aria-label="More options"
            aria-haspopup="menu"
            aria-expanded={moreOpen}
            aria-controls="mobile-more-menu"
            onClick={() => setMoreOpen((value) => !value)}
            className={clsx(
              "mobile-tab-link flex min-h-18 w-full flex-col items-center justify-center gap-1 px-0.5 py-1 text-center text-[10px] leading-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[var(--color-accent-text)]",
              isWatchlistActive || moreOpen ? "mobile-tab-link-active font-semibold" : "font-medium",
            )}
          >
            <NavIcon name="more" className="size-5 shrink-0" />
            <span className="line-clamp-2 max-w-full [overflow-wrap:anywhere]">More</span>
          </button>

          {moreOpen && (
            <div
              id="mobile-more-menu"
              role="menu"
              aria-label="More options"
              className="absolute bottom-full right-1 mb-2 min-w-[180px] rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-2 shadow-[0_18px_32px_rgba(2,6,23,0.38),0_8px_16px_rgba(0,0,0,0.18)]"
            >
              <Link
                href="/watchlist"
                role="menuitem"
                aria-current={isWatchlistActive ? "page" : undefined}
                onClick={closeMore}
                className={clsx(
                  "flex min-h-11 w-full items-center gap-3 rounded-[var(--radius-md)] px-3 text-sm font-medium transition-[background-color,color,transform] duration-200 hover:bg-[var(--color-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-accent)] active:scale-[0.98]",
                  isWatchlistActive
                    ? "bg-[var(--color-accent-muted)] text-[var(--color-accent-text)]"
                    : "text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]",
                )}
              >
                <NavIcon name="watchlist" className="size-5 shrink-0" />
                <span>Watchlist</span>
              </Link>
            </div>
          )}
        </li>
      </ul>
    </nav>
  );
}
