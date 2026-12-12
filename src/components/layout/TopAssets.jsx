"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { COIN_LOGOS } from "../../lib/coinAssets";
import Card from "../ui/Card";
import ErrorState from "../ui/ErrorState";
import Skeleton from "../ui/Skeleton";
import DataSourceStatus from "./DataSourceStatus";

const INITIAL_COUNT = 4;

function formatAssetPrice(value) {
  if (value == null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: Math.abs(value) < 1 ? 8 : Math.abs(value) < 10 ? 4 : 2,
  }).format(value);
}

function formatAssetChange(value) {
  if (value == null || !Number.isFinite(value)) return "—";
  return `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
}

function AssetTrend({ prices, change }) {
  const values = (prices ?? []).filter(Number.isFinite);
  if (values.length < 2) return <span className="top-assets-trend-empty" aria-label="Seven-day trend unavailable">—</span>;

  // Sample the actual seven-day series to retain the simple line in the design.
  const sampleCount = Math.min(10, values.length);
  const sample = Array.from({ length: sampleCount }, (_, index) => values[Math.round(index * (values.length - 1) / (sampleCount - 1))]);
  const min = Math.min(...sample);
  const range = Math.max(...sample) - min;
  const points = sample.map((value, index) => `${2 + index * 44 / (sampleCount - 1)},${range ? 22 - (value - min) / range * 18 : 13}`).join(" ");
  const positive = Number.isFinite(change) ? change >= 0 : values[values.length - 1] >= values[0];

  return (
    <svg className={`top-assets-trend ${positive ? "is-up" : "is-down"}`} viewBox="0 0 48 26" role="img" aria-label={positive ? "Positive seven-day trend" : "Negative seven-day trend"}>
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * @param {{ coins?: Array<{ id: string, name: string, symbol: string, market_cap_rank?: number | null, current_price?: number | null, price_change_percentage_24h?: number | null, price_change_percentage_7d_in_currency?: number | null, sparkline_in_7d?: { price: number[] } | null }>, loading?: boolean, isError?: boolean, status?: string, freshness?: { timestamp: number, source: "provider" | "response" } | null }} props
 */
export default function TopAssets({ coins = [], loading = false, isError = false, status = "waiting", freshness }) {
  const [expanded, setExpanded] = useState(false);
  const cardRef = useRef(null);
  const displayed = expanded ? coins : coins.slice(0, INITIAL_COUNT);

  return (
    <Card ref={cardRef} className="market-panel top-assets scroll-mt-24">
      <div className="top-assets-header">
        <h2>Top assets</h2>
        <div className="top-assets-status">
          <DataSourceStatus status={status} compact lastUpdatedAt={freshness?.timestamp} timestampSource={freshness?.source} />
        </div>
        <p>Leading crypto by market cap</p>
        <span className="top-assets-trend-heading">7D TREND <svg viewBox="0 0 12 8" aria-hidden="true"><path d="m2 2 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
      </div>

      {loading ? (
        <div className="top-assets-loading"><Skeleton variant="row" /><Skeleton variant="row" /><Skeleton variant="row" /><Skeleton variant="row" /></div>
      ) : isError ? (
        <ErrorState title="Market data unavailable" description="We could not refresh the latest market overview." />
      ) : (
        <>
          <ul id="top-assets-list" className="top-assets-list" aria-label="Top assets">
            {displayed.map((coin) => {
              const change = coin.price_change_percentage_24h;
              return (
                <li key={coin.id}>
                  <Link href={`/coin/${encodeURIComponent(coin.id)}`} className="top-assets-row">
                    {COIN_LOGOS[coin.id] ? (
                      <Image src={COIN_LOGOS[coin.id]} alt="" width={40} height={40} className="top-assets-logo" />
                    ) : (
                      <span className="top-assets-logo top-assets-logo-fallback">{coin.symbol.slice(0, 2).toUpperCase()}</span>
                    )}
                    <span className="top-assets-identity">
                      <span className="top-assets-name">{coin.name}</span>
                      <span className="top-assets-meta">{coin.symbol.toUpperCase()} <span aria-hidden="true">·</span> {coin.market_cap_rank != null ? `#${coin.market_cap_rank}` : "—"}</span>
                    </span>
                    <AssetTrend prices={coin.sparkline_in_7d?.price} change={coin.price_change_percentage_7d_in_currency} />
                    <span className="top-assets-prices">
                      <span className="top-assets-price">{formatAssetPrice(coin.current_price)}</span>
                      <span className={`top-assets-change ${change == null || !Number.isFinite(change) ? "is-neutral" : change >= 0 ? "is-up" : "is-down"}`}>{formatAssetChange(change)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {coins.length > INITIAL_COUNT && (
            <button
              type="button"
              className="top-assets-toggle"
              aria-expanded={expanded}
              aria-controls="top-assets-list"
              onClick={() => {
                if (expanded) cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                setExpanded(!expanded);
              }}
            >
              {expanded ? "View less" : "View all"}
              <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3.5 10h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
        </>
      )}
    </Card>
  );
}
