"use client";

import Link from "next/link";
import AccountAction from "./AccountAction";
import DashboardActionsMenu from "./DashboardActionsMenu";
import NavIcon from "./NavIcon";

const STATUS_COPY = {
  live: { label: "Live market", state: "live" },
  cached: { label: "Live market", state: "live" },
  updating: { label: "Syncing", state: "updating" },
  stale: { label: "Data delayed", state: "stale" },
  offline: { label: "Market offline", state: "offline" },
  unavailable: { label: "Market offline", state: "offline" },
  waiting: { label: "Connecting", state: "updating" },
};

const compactUsd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
});

const compactUsdTrimmed = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function formatMarketCap(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return compactUsd.format(value);
}

function formatCompactUsd(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return compactUsdTrimmed.format(value);
}

/**
 * @param {{
 *   marketCap: number | null,
 *   marketCapChange?: number | null,
 *   coins?: import("../../lib/types").MarketCoin[],
 *   loading?: boolean,
 *   status?: keyof typeof STATUS_COPY,
 * }} props
 */
export default function MarketHero({
  marketCap,
  marketCapChange,
  coins = [],
  loading = false,
  status = "waiting",
}) {
  const isUp = (marketCapChange ?? 0) >= 0;
  const statusMeta = STATUS_COPY[status] ?? STATUS_COPY.waiting;
  const totalVolume = coins.reduce((sum, coin) => sum + (Number(coin.total_volume) || 0), 0);

  return (
    <section className="market-hero" aria-labelledby="market-overview-title">
      <div className="market-summary">
        <div className="dashboard-topbar">
          <div className="dashboard-title-row">
            <div className="dashboard-title-side">
              <AccountAction />
            </div>
            {/* Visually removed from the hero, kept for screen readers so the page still has a level-one heading. */}
            <h1 id="market-overview-title" className="sr-only">Market Overview</h1>
            <div className="dashboard-topbar-actions">
              <DashboardActionsMenu coins={coins} loading={loading} />
            </div>
          </div>

          <div className="dashboard-meta-row">
            <span
              className="market-status-chip"
              data-state={statusMeta.state}
              role="status"
              aria-label={`Market data status: ${statusMeta.label}`}
            >
              <span className="market-status-dot" aria-hidden="true" />
              {statusMeta.label}
            </span>
          </div>
        </div>

        <div className="market-summary-body">
          <div className="market-summary-head">
            <p className="market-summary-label">
              Tracked market cap
              {coins.length > 0 && (
                <span className="market-summary-label-count">{coins.length} assets</span>
              )}
            </p>
            <p className="market-summary-value font-tabular" aria-busy={loading || undefined}>
              <span aria-hidden={loading ? true : undefined}>{loading ? "—" : formatMarketCap(marketCap)}</span>
              <span className="sr-only">
                {loading
                  ? "Loading tracked market cap"
                  : `Tracked market cap ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(marketCap)} across ${coins.length} assets`}
              </span>
            </p>
            {marketCapChange != null && (
              <span className={`market-summary-change font-tabular ${isUp ? "up" : "down"}`}>
                <NavIcon name={isUp ? "arrowUp" : "arrowDown"} className="size-3.5" />
                {isUp ? "+" : ""}
                {Number(marketCapChange).toFixed(2)}%
                <span className="font-medium opacity-70">· 24h</span>
              </span>
            )}
          </div>

          <div className="market-summary-divider" />

          <dl className="market-summary-meta">
            <div>
              <dt className="market-summary-meta-label">Tracked 24h volume</dt>
              <dd className="market-summary-meta-value font-tabular">{loading ? "—" : formatCompactUsd(totalVolume)}</dd>
            </div>
            <div>
              <dt className="market-summary-meta-label">Assets tracked</dt>
              <dd className="market-summary-meta-value font-tabular">{loading ? "—" : coins.length}</dd>
            </div>
          </dl>

          <div className="market-hero-actions">
            <Link href="/market" className="market-hero-cta">
              <span className="market-hero-cta-label">View markets</span>
              <NavIcon name="arrowRight" className="market-hero-cta-arrow size-4 shrink-0" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
