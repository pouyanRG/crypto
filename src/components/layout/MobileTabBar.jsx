"use client";

import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import NavIcon from "./NavIcon";
import { NAV_LINKS, isActivePath } from "./navLinks";

export default function MobileTabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 md:hidden"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 0.75rem)" }}
    >
      <ul className="glass-nav mx-auto flex max-w-md items-stretch gap-0.5 rounded-[24px] p-1.5">
        {NAV_LINKS.map((link) => {
          const isActive = isActivePath(pathname, link.href);

          return (
            <li key={link.href} className="min-w-0 flex-1">
              <Link
                href={link.href}
                aria-current={isActive ? "page" : undefined}
                className={clsx(
                  "relative flex h-14 flex-col items-center justify-center rounded-[18px] text-[10px] font-semibold tracking-[-0.01em] transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[var(--color-accent)] active:scale-[0.97]",
                  isActive
                    ? "bg-[linear-gradient(160deg,rgba(59,130,246,0.22),rgba(79,70,229,0.14))] text-[var(--color-text-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                    : "text-[var(--color-text-muted)] hover:bg-white/5 hover:text-[var(--color-text-secondary)]",
                )}
              >
                <NavIcon
                  name={link.icon}
                  className={clsx(
                    "size-[21px] transition-colors duration-200",
                    isActive ? "text-[var(--color-accent-text)] drop-shadow-[0_0_8px_rgba(96,165,250,0.55)]" : undefined,
                  )}
                />
                <span className="mt-1 truncate leading-[1.2]">{link.label}</span>
                <span
                  aria-hidden="true"
                  className={clsx(
                    "mt-[2px] h-1 w-1 rounded-full transition-opacity duration-200",
                    isActive
                      ? "bg-[var(--color-accent-text)] opacity-100 shadow-[0_0_8px_var(--color-accent)]"
                      : "opacity-0",
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
