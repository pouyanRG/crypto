"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import MiniAreaChart from "../widgets/MiniAreaChart";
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

function SparkleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4 shrink-0" fill="currentColor">
      <path d="M12 2l1.8 5.6L19 9l-5.2 1.4L12 16l-1.8-5.6L5 9l5.2-1.4L12 2Z" />
    </svg>
  );
}

/**
 * @param {{
 *   marketCap: number | null,
 *   marketCapChange?: number | null,
 *   marketCapSeries?: import("../../lib/types").VolumePoint[],
 *   coins?: import("../../lib/types").MarketCoin[],
 *   loading?: boolean,
 *   status?: keyof typeof STATUS_COPY,
 * }} props
 */
export default function MarketHero({
  marketCap,
  marketCapChange,
  marketCapSeries = [],
  coins = [],
  loading = false,
  status = "waiting",
}) {
  const [portalReady, setPortalReady] = useState(false);
  useEffect(() => setPortalReady(true), []);

  const isUp = (marketCapChange ?? 0) >= 0;
  const statusMeta = STATUS_COPY[status] ?? STATUS_COPY.waiting;
  const totalVolume = coins.reduce((sum, coin) => sum + (Number(coin.total_volume) || 0), 0);
  const hasSeries = marketCapSeries.length > 1;
  const trendColor = isUp ? "var(--color-up)" : "var(--color-down)";

  return (
    <section className="market-hero" aria-labelledby="market-overview-title">
      <div className="market-summary">
        <div className="dashboard-topbar">
          <div className="dashboard-title-row">
            {/* Visually removed from the hero, kept for screen readers so the page still has a level-one heading. */}
            <h1 id="market-overview-title" className="sr-only">Market Overview</h1>
          </div>

        </div>

        <div className="market-summary-body">
          <div className="market-summary-head">
            <div className="market-summary-eyebrow">
              <p className="market-summary-label">Total market cap</p>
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
            <p className="market-summary-value font-display" aria-busy={loading || undefined}>
              <span aria-hidden={loading ? true : undefined}>{loading ? "—" : formatMarketCap(marketCap)}</span>
              <span className="sr-only">
                {loading
                  ? "Loading total market cap"
                  : `Total market cap ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(marketCap)}`}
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

          {hasSeries && (
            <div className="market-summary-spark" style={{ color: trendColor }} aria-hidden="true">
              <MiniAreaChart id="hero-pulse" data={marketCapSeries} color={trendColor} width={112} height={56} />
            </div>
          )}

          <div className="market-summary-divider" />

          <dl className="market-summary-meta">
            <div>
              <dt className="market-summary-meta-label">24h volume</dt>
              <dd className="market-summary-meta-value font-tabular">{loading ? "—" : formatCompactUsd(totalVolume)}</dd>
            </div>
            <div>
              <dt className="market-summary-meta-label">Assets tracked</dt>
              <dd className="market-summary-meta-value font-tabular">{loading ? "—" : coins.length}</dd>
            </div>
          </dl>

          <div className="market-hero-actions">
            <Link href="/market" className="market-hero-cta">
              <span className="market-hero-cta-icon" aria-hidden="true">
                <SparkleIcon />
              </span>
              <span className="market-hero-cta-label">Review opportunities</span>
              <span className="market-hero-cta-arrow" aria-hidden="true">
                <NavIcon name="arrowRight" className="size-4" />
              </span>
            </Link>
          </div>
        </div>
      </div>
      {portalReady && createPortal(
        <div className="dashboard-floating-controls">
          <div className="dashboard-title-side"><AccountAction /></div>
          <div className="dashboard-topbar-actions">
            <DashboardActionsMenu coins={coins} loading={loading} />
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
}
