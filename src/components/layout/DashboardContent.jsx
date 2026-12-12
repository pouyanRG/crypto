"use client";

import Image from "next/image";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import useCoinsMarket from "../../lib/hooks/useCoinsMarket";
import { COIN_LOGOS, MARKET_COIN_IDS } from "../../lib/coinAssets";
import { formatPrice } from "../../lib/formatters";
import { useAppStore } from "../../lib/store/useAppStore";
import Card from "../ui/Card";
import ErrorState from "../ui/ErrorState";
import Skeleton from "../ui/Skeleton";
import MarketHero from "./MarketHero";
import TopAssets from "./TopAssets";
import { getMarketDataFreshness } from "../../lib/marketFreshness";

const formatChange = (value) =>
  value == null ? "—" : `${value >= 0 ? "+" : ""}${Number(value).toFixed(2)}%`;

const Sparkline = dynamic(() => import("../market/Sparkline"), { ssr: false });
const LineChartWidget = dynamic(() => import("../widgets/LineChartWidget"), { ssr: false });

export default function DashboardContent() {
  const [chartNow, setChartNow] = useState(0);
  const { data, isLoading, isError, isFetching, dataUpdatedAt, refetch } = useCoinsMarket({ ids: MARKET_COIN_IDS, perPage: MARKET_COIN_IDS.length });
  useEffect(() => {
    const timeoutId = window.setTimeout(() => setChartNow(Date.now()), 0);
    return () => window.clearTimeout(timeoutId);
  }, []);
  const coins = data ?? [];
  const marketDataFreshness = getMarketDataFreshness(data, dataUpdatedAt);
  const pulseStatus = isError ? (data ? "stale" : "unavailable") : isFetching ? "updating" : marketDataFreshness?.source === "provider" ? "live" : "cached";
  const watchlistIds = useAppStore((state) => state.watchlistIds);
  const marketCapSeries = useMemo(() => {
    const list = (data ?? []).filter(
      (coin) => coin.sparkline_in_7d?.price?.length > 1 && coin.current_price && coin.market_cap,
    );
    if (!list.length) return [];
    const length = Math.min(...list.map((coin) => coin.sparkline_in_7d.price.length));
    const stepMs = (7 * 24 * 60 * 60 * 1000) / length;
    return Array.from({ length }, (_, index) => ({
      timestamp: chartNow - (length - 1 - index) * stepMs,
      value: list.reduce((sum, coin) => {
        const prices = coin.sparkline_in_7d.price;
        const supply = coin.market_cap / coin.current_price;
        return sum + prices[prices.length - length + index] * supply;
      }, 0),
    }));
  }, [chartNow, data]);
  const watchlistCoins = watchlistIds
    .map((id) => coins.find((coin) => coin.id === id))
    .filter(Boolean);
  const gainers = [...coins].filter((coin) => Number(coin.price_change_percentage_24h) >= 0).slice(0, 3);
  const losers = [...coins].filter((coin) => Number(coin.price_change_percentage_24h) < 0).slice(0, 3);
  const marketCap = coins.reduce((sum, coin) => sum + (coin.market_cap ?? 0), 0);
  const marketCapChange = marketCap > 0
    ? coins.reduce(
        (sum, coin) => sum + (Number(coin.market_cap) || 0) * (Number(coin.price_change_percentage_24h) || 0),
        0,
      ) / marketCap
    : null;
  const getCoinSparkline = (coin) => (coin.sparkline_in_7d?.price ?? []).map((value) => ({ value }));

  return (
    <div className="dashboard-shell pt-0 pb-6 sm:pb-8">
      <MarketHero
        marketCap={marketCap}
        marketCapChange={coins.length ? marketCapChange : null}
        marketCapSeries={marketCapSeries}
        coins={coins}
        loading={isLoading}
        status={pulseStatus}
      />

      <section aria-label="Total market capitalization chart">
        {isLoading ? (
          <Card>
            <div className="mb-5 flex items-center justify-between gap-4">
              <h2 className="text-base font-semibold tracking-[-0.02em] text-[var(--color-text-primary)]">Market trend</h2>
              <span className="text-xs text-[var(--color-text-muted)]">USD</span>
            </div>
            <Skeleton className="h-64 w-full" />
          </Card>
        ) : isError ? (
          <Card>
            <ErrorState
              title="Total market cap unavailable"
              description="Could not load the 7-day market cap data."
              onRetry={refetch}
            />
          </Card>
        ) : (
          <LineChartWidget title="Market trend" data={marketCapSeries} dataKey="value" xKey="timestamp" />
        )}
      </section>

      <section className="market-grid" aria-label="Market trends and movers">
        <TopAssets
          coins={coins}
          loading={isLoading}
          isError={isError}
          status={pulseStatus}
          freshness={marketDataFreshness}
        />

        <aside className="market-side" aria-label="Side panels">
          <Card className="market-side-card">
            <div className="market-side-heading mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Top movers</p>
                <h2 className="mt-1 text-base font-semibold tracking-[-0.03em] text-[var(--color-text-primary)]">Momentum</h2>
              </div>
              <span className="rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-glass)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--color-text-muted)]">24h</span>
            </div>

            {gainers.length === 0 && losers.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">No momentum data available</p>
            ) : (
              <div className="grid gap-6">
                {[{ label: "Gainers", items: gainers, colorClass: "text-[var(--color-up)]", prefix: "+" }, { label: "Losers", items: losers, colorClass: "text-[var(--color-down)]", prefix: "" }].map((group) => (
                  <div key={group.label}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className={`text-xs font-semibold uppercase tracking-wide ${group.colorClass}`}>{group.label}</span>
                      <span className="text-xs text-[var(--color-text-muted)]">{group.items.length}</span>
                    </div>
                    <ul className="divide-y divide-[var(--color-border-subtle)]">
                      {group.items.map((coin, index) => (
                        <li key={coin.id} className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className="w-4 shrink-0 text-xs text-[var(--color-text-muted)]">{index + 1}</span>
                            <span className="truncate text-sm font-medium text-[var(--color-text-primary)]">{coin.symbol.toUpperCase()}</span>
                          </span>
                          <span className={`shrink-0 font-tabular text-sm font-medium ${group.colorClass}`}>
                            {group.prefix}{Number(coin.price_change_percentage_24h || 0).toFixed(2)}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="market-side-card">
            <div className="market-side-heading mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="eyebrow">Market signal</p>
                <h2 className="mt-1 text-base font-semibold tracking-[-0.03em] text-[var(--color-text-primary)]">Watchlist</h2>
              </div>
              <Link
                href="/watchlist"
                className="market-manage-link inline-flex min-h-9 items-center justify-center gap-2 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-glass)] px-3 py-1 text-xs font-semibold text-[var(--color-text-secondary)] backdrop-blur-md transition-all duration-200 ease-out hover:border-[var(--color-border-strong)] hover:text-[var(--color-text-primary)] active:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
              >
                Manage
              </Link>
            </div>

            {watchlistCoins.length === 0 ? (
              <p className="text-sm text-[var(--color-text-muted)]">No assets to show yet</p>
            ) : (
              <ul className="divide-y divide-[var(--color-border-subtle)]">
                {watchlistCoins.map((coin) => {
                  const change = coin.price_change_percentage_24h;
                  return (
                    <li key={coin.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <Link
                        href={`/coin/${coin.id}`}
                        className="flex min-w-0 items-center gap-3 rounded-[var(--radius-md)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
                      >
                        {COIN_LOGOS[coin.id] ? (
                          <Image src={COIN_LOGOS[coin.id]} alt="" width={32} height={32} className="coin-mark shrink-0 object-contain" />
                        ) : (
                          <span className="coin-mark shrink-0">{coin.symbol.slice(0, 2).toUpperCase()}</span>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[var(--color-text-primary)]">{coin.name}</div>
                          <div className="text-xs uppercase text-[var(--color-text-muted)]">{coin.symbol}</div>
                      </div>
                      </Link>
                      <div className="flex shrink-0 items-center gap-3">
                        <Sparkline data={getCoinSparkline(coin)} positive={(coin.price_change_percentage_7d_in_currency ?? 0) >= 0} />
                        <div className="text-right">
                          <div className="font-tabular text-sm font-semibold text-[var(--color-text-primary)]">{formatPrice(coin.current_price)}</div>
                          <span className={`price-pill mt-1 ${change >= 0 ? "up" : "down"}`}>{formatChange(change)}</span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </aside>
      </section>
    </div>
  );
}
