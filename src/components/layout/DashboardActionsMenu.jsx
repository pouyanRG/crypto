"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import NavIcon from "./NavIcon";
import ThemeSwitcher from "./ThemeSwitcher";

const CLOSED_SIZE = 40;
const OPEN_WIDTH = 210;
const ITEM_HEIGHT = 48;
const PANEL_PADDING = 10;
const ITEM_COUNT = 3;
const OPEN_HEIGHT = PANEL_PADDING * 2 + ITEM_COUNT * ITEM_HEIGHT;

function downloadMarketCsv(coins) {
  const rows = [
    ["id", "name", "symbol", "current_price", "change_24h_percent", "market_cap", "total_volume"],
    ...coins.map((coin) => [
      coin.id,
      coin.name,
      coin.symbol,
      coin.current_price,
      coin.price_change_percentage_24h,
      coin.market_cap,
      coin.total_volume,
    ]),
  ];
  const csv = rows
    .map((row) => row.map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "crypto-market.csv";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function ExportIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 15V3m0 0 4 4m-4-4-4 4M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
    </svg>
  );
}

export default function DashboardActionsMenu({ coins = [], loading = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const [direction, setDirection] = useState("down");
  const menuRef = useRef(null);
  const triggerRef = useRef(null);

  const openMenu = useCallback(() => {
    const trigger = triggerRef.current;
    if (trigger && typeof window !== "undefined") {
      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceAbove = rect.top;
      // Grow upward when there is not enough room below (and more room above).
      setDirection(spaceBelow < OPEN_HEIGHT + 16 && spaceAbove > spaceBelow ? "up" : "down");
    }
    setIsOpen(true);
  }, []);

  const closeMenu = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!menuRef.current?.contains(event.target)) closeMenu();
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMenu();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [closeMenu, isOpen]);

  return (
    <div ref={menuRef} className="dashboard-glass-menu-anchor md:hidden">
      <div
        className="dashboard-glass-menu"
        data-state={isOpen ? "open" : "closed"}
        data-direction={direction}
        style={{
          width: isOpen ? OPEN_WIDTH : CLOSED_SIZE,
          height: isOpen ? OPEN_HEIGHT : CLOSED_SIZE,
        }}
      >
        <button
          ref={triggerRef}
          type="button"
          aria-label={isOpen ? "Close dashboard options" : "Open dashboard options"}
          aria-haspopup="menu"
          aria-expanded={isOpen}
          aria-controls="dashboard-actions-menu"
          tabIndex={isOpen ? -1 : 0}
          className="dashboard-glass-menu__trigger"
          onClick={() => (isOpen ? closeMenu() : openMenu())}
        >
          <span className="dashboard-glass-menu__dots" aria-hidden="true">
            <NavIcon name="more" className="size-6" />
          </span>
        </button>
        <div
          id="dashboard-actions-menu"
          role="menu"
          aria-label="Dashboard options"
          aria-hidden={!isOpen || undefined}
          data-state={isOpen ? "open" : "closed"}
          inert={!isOpen || undefined}
          className="dashboard-glass-menu__panel"
        >
          <Link
            href="/watchlist"
            role="menuitem"
            tabIndex={isOpen ? 0 : -1}
            className="inline-flex min-h-11 w-full items-center justify-start gap-3 rounded-[var(--radius-md)] px-3 text-sm font-medium text-[var(--color-text-secondary)] transition-[background-color,color,transform] duration-200 hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-accent)] active:scale-[0.98]"
            onClick={closeMenu}
          >
            <span>Watchlist</span>
            <NavIcon name="watchlist" className="size-5" />
          </Link>
          <button
            type="button"
            role="menuitem"
            disabled={loading || coins.length === 0}
            tabIndex={isOpen ? 0 : -1}
            className="inline-flex min-h-11 w-full items-center justify-start gap-3 rounded-[var(--radius-md)] px-3 text-sm font-medium text-[var(--color-text-secondary)] transition-[background-color,color,transform] duration-200 hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-accent)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
            onClick={() => {
              downloadMarketCsv(coins);
              closeMenu();
            }}
          >
            <span>Export</span>
            <ExportIcon />
          </button>
          <ThemeSwitcher compact onAction={closeMenu} tabIndex={isOpen ? 0 : -1} />
        </div>
      </div>
    </div>
  );
}
