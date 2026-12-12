"use client";

import Link from "next/link";
import GlassMenu from "../ui/GlassMenu";
import NavIcon from "./NavIcon";
import ThemeSwitcher from "./ThemeSwitcher";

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
  return (
    <GlassMenu menuLabel="Dashboard options" anchorClassName="dashboard-glass-menu-anchor md:hidden" className="md:hidden">
          <Link
            href="/watchlist"
            role="menuitem"
            className="inline-flex min-h-11 w-full items-center justify-start gap-3 rounded-[var(--radius-md)] px-3 text-sm font-medium text-[var(--color-text-secondary)] transition-[background-color,color,transform] duration-200 hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-accent)] active:scale-[0.98]"
          >
            <span>Watchlist</span>
            <NavIcon name="watchlist" className="size-5" />
          </Link>
          <button
            type="button"
            role="menuitem"
            disabled={loading || coins.length === 0}
            className="inline-flex min-h-11 w-full items-center justify-start gap-3 rounded-[var(--radius-md)] px-3 text-sm font-medium text-[var(--color-text-secondary)] transition-[background-color,color,transform] duration-200 hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--color-accent)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50"
            onClick={() => {
              downloadMarketCsv(coins);
            }}
          >
            <span>Export</span>
            <ExportIcon />
          </button>
          <ThemeSwitcher compact />
    </GlassMenu>
  );
}
