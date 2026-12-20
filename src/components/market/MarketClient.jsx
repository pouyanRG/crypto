"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import useCoinsMarket from "../../lib/hooks/useCoinsMarket";
import useTrendingCoins from "../../lib/hooks/useTrendingCoins";
import { useAppStore } from "../../lib/store/useAppStore";
import Card from "../ui/Card";
import Button from "../ui/Button";
import SearchBar from "./SearchBar";
import TabsBar from "./TabsBar";
import MarketTable from "./MarketTable";

const PER_PAGE = 100;
const PAGE_SIZE = 50;
const TABS = ["all", "trending", "high_volume", "watchlist"];
const DEFAULTS = { tab: "all", sort: "market_cap", dir: "desc", page: "1", q: "" };
const SORT_OPTIONS = [
  ["market_cap:desc", "Market cap ↓"],
  ["price:desc", "Price ↓"],
  ["change_24h:desc", "24h change ↓"],
  ["change_24h:asc", "24h change ↑"],
  ["volume:desc", "Volume ↓"],
];
const SORT_FIELDS = {
  rank: "market_cap_rank",
  price: "current_price",
  change_1h: "price_change_percentage_1h_in_currency",
  change_24h: "price_change_percentage_24h",
  change_7d: "price_change_percentage_7d_in_currency",
  volume: "total_volume",
  market_cap: "market_cap",
};
const SORT_FIELD_LABELS = {
  rank: "rank",
  price: "price",
  change_1h: "1-hour change",
  change_24h: "24-hour change",
  change_7d: "7-day change",
  volume: "volume",
  market_cap: "market cap",
};
const compactUsdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});

function SortDirectionIcon({ direction }) {
  return (
    <svg viewBox="0 0 20 20" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {direction === "asc"
        ? <><path d="M6 16V4m0 0L3 7m3-3 3 3" /><path d="M14 4v12m0 0 3-3m-3 3-3-3" /></>
        : <><path d="M6 4v12m0 0 3-3m-3 3-3-3" /><path d="M14 16V4m0 0-3 3m3-3 3 3" /></>}
    </svg>
  );
}

function sortCoins(coins, sort) {
  const field = SORT_FIELDS[sort.key] ?? SORT_FIELDS.market_cap;
  const direction = sort.direction === "asc" ? 1 : -1;
  return [...coins].sort((a, b) => {
    const first = a[field];
    const second = b[field];
    if (first == null) return second == null ? 0 : 1;
    if (second == null) return -1;
    return (first - second) * direction;
  });
}

function getDefaultSort(tab) {
  if (tab === "high_volume") return { sort: "volume", dir: "desc" };
  return { sort: DEFAULTS.sort, dir: DEFAULTS.dir };
}

function useMarketUrlState() {
  const pathname = usePathname();
  const params = useSearchParams();

  const rawTab = params.get("tab");
  const rawSort = params.get("sort");
  const rawDir = params.get("dir");
  const tab = TABS.includes(rawTab) ? rawTab : DEFAULTS.tab;
  const defaultSort = getDefaultSort(tab);
  const sortKey = rawSort && SORT_FIELDS[rawSort] ? rawSort : defaultSort.sort;
  const direction = rawDir === "asc" || rawDir === "desc" ? rawDir : defaultSort.dir;
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const q = params.get("q") ?? "";

  const update = useCallback(
    (patch) => {
      const next = new URLSearchParams(params.toString());
      const nextTab = "tab" in patch ? String(patch.tab ?? "") : (next.get("tab") ?? DEFAULTS.tab);
      const tabDefaults = { ...DEFAULTS, ...getDefaultSort(nextTab) };

      for (const [key, value] of Object.entries(patch)) {
        const text = value == null ? "" : String(value);
        if (text === "" || text === tabDefaults[key]) next.delete(key);
        else next.set(key, text);
      }

      // When the tab changes, drop sort/dir that merely restate the new tab's defaults.
      if ("tab" in patch) {
        if (!("sort" in patch)) {
          const sortValue = next.get("sort") ?? DEFAULTS.sort;
          if (sortValue === tabDefaults.sort) next.delete("sort");
        }
        if (!("dir" in patch)) {
          const dirValue = next.get("dir") ?? DEFAULTS.dir;
          if (dirValue === tabDefaults.dir) next.delete("dir");
        }
      }

      if (!("page" in patch)) next.delete("page");
      const qs = next.toString();
      window.history.replaceState(null, "", qs ? `${pathname}?${qs}` : pathname);
    },
    [params, pathname],
  );

  return { tab, sortKey, direction, page, q, update };
}

export default function MarketClient() {
  const { tab, sortKey, direction, page, q, update } = useMarketUrlState();
  const [search, setSearch] = useState(q);
  const [prevQ, setPrevQ] = useState(q);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const sortMenuRef = useRef(null);

  if (q !== prevQ) {
    setPrevQ(q);
    setSearch(q);
  }

  useEffect(() => {
    if (!sortMenuOpen) return;

    const handlePointerDown = (event) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(event.target)) {
        setSortMenuOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSortMenuOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sortMenuOpen]);

  useEffect(() => {
    if (search.trim() === q) return;
    const timeout = setTimeout(() => update({ q: search.trim() }), 250);
    return () => clearTimeout(timeout);
  }, [search, q, update]);

  const isTrendingTab = tab === "trending";
  const isWatchlistTab = tab === "watchlist";
  const isMarketTab = tab === "all" || tab === "high_volume";
  const marketOrder = tab === "high_volume" ? "volume_desc" : "market_cap_desc";

  const {
    data: marketData,
    isLoading: isMarketLoading,
    isError: isMarketError,
    refetch: refetchMarket,
  } = useCoinsMarket({ page: 1, perPage: PER_PAGE, order: marketOrder, enabled: isMarketTab });

  const {
    data: trendingData,
    isLoading: isTrendingLoading,
    isError: isTrendingError,
    refetch: refetchTrending,
  } = useTrendingCoins({ enabled: isTrendingTab });

  const trendingIds = useMemo(() => (trendingData ?? []).map((coin) => coin.id), [trendingData]);

  const {
    data: trendingMarketData,
    isLoading: isTrendingMarketLoading,
    isError: isTrendingMarketError,
    refetch: refetchTrendingMarket,
  } = useCoinsMarket({
    ids: trendingIds,
    perPage: Math.max(trendingIds.length, 1),
    enabled: isTrendingTab && trendingIds.length > 0,
  });

  const watchlistIds = useAppStore((state) => state.watchlistIds);
  const toggleWatchlist = useAppStore((state) => state.toggleWatchlist);
  const handleToggleWatchlist = useCallback((coin) => toggleWatchlist(coin.id), [toggleWatchlist]);

  const {
    data: watchlistData,
    isLoading: isWatchlistLoading,
    isError: isWatchlistError,
    refetch: refetchWatchlist,
  } = useCoinsMarket({
    ids: watchlistIds,
    perPage: Math.max(watchlistIds.length, 1),
    enabled: isWatchlistTab && watchlistIds.length > 0,
  });

  const coins = useMemo(() => {
    if (tab === "trending") return trendingMarketData ?? [];
    if (tab === "watchlist") return watchlistData ?? [];
    return marketData ?? [];
  }, [tab, trendingMarketData, watchlistData, marketData]);
  const totalListedVolume = useMemo(
    () => coins.reduce((total, coin) => total + (Number.isFinite(coin.total_volume) ? coin.total_volume : 0), 0),
    [coins],
  );
  const formattedListedVolume = compactUsdFormatter.format(totalListedVolume);

  const isLoading = isTrendingTab
    ? isTrendingLoading || (trendingIds.length > 0 && isTrendingMarketLoading)
    : isWatchlistTab
      ? watchlistIds.length > 0 && isWatchlistLoading
      : isMarketLoading;

  const isError = isTrendingTab
    ? isTrendingError || (trendingIds.length > 0 && isTrendingMarketError)
    : isWatchlistTab
      ? watchlistIds.length > 0 && isWatchlistError
      : isMarketError;

  const refetch = useCallback(() => {
    if (isTrendingTab) {
      refetchTrending();
      if (trendingIds.length > 0) refetchTrendingMarket();
      return;
    }
    if (isWatchlistTab) {
      if (watchlistIds.length > 0) refetchWatchlist();
      return;
    }
    refetchMarket();
  }, [isTrendingTab, isWatchlistTab, refetchTrending, refetchTrendingMarket, refetchWatchlist, refetchMarket, trendingIds.length, watchlistIds.length]);

  const visibleCoins = useMemo(() => {
    const term = q.trim().toLowerCase();
    let result = coins;
    if (term) {
      result = result.filter(
        (coin) => coin.name?.toLowerCase().includes(term) || coin.symbol?.toLowerCase().includes(term),
      );
    }

    if (tab === "trending" && sortKey === "market_cap" && direction === "desc") {
      const order = new Map(trendingIds.map((id, index) => [id, index]));
      return [...result].sort(
        (a, b) => (order.get(a.id) ?? Number.POSITIVE_INFINITY) - (order.get(b.id) ?? Number.POSITIVE_INFINITY),
      );
    }

    return sortCoins(result, { key: sortKey, direction });
  }, [coins, q, tab, sortKey, direction, trendingIds]);

  const pageCount = Math.max(1, Math.ceil(visibleCoins.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount);
  const paginatedCoins = visibleCoins.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleSort = (key) =>
    update({ sort: key, dir: sortKey === key && direction === "desc" ? "asc" : "desc" });

  const handleTabChange = (next) => {
    const patch = { tab: next };
    if (next === "high_volume") {
      patch.sort = "volume";
      patch.dir = "desc";
    } else {
      patch.sort = "market_cap";
      patch.dir = "desc";
    }
    update(patch);
  };

  const currentSortValue = `${sortKey}:${direction}`;
  const currentSortFieldLabel = SORT_FIELD_LABELS[sortKey] ?? "market cap";
  const sortTriggerLabel = `Sort coins by ${currentSortFieldLabel}, ${direction === "asc" ? "ascending" : "descending"}`;

  const goToPage = (nextPage) => {
    update({ page: nextPage });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const emptyMessage =
    tab === "watchlist" && watchlistIds.length === 0
      ? "Your watchlist is empty. Star coins from All, Trending, or High Volume to track them here."
      : q
        ? `No coins match "${q}"`
        : tab === "trending"
          ? "No trending coins available right now"
          : "No market data available";

  return (
    <section className="market-page space-y-4">
      <div className="market-page-heading">
        <h1 className="market-page-title text-2xl leading-tight font-semibold tracking-[var(--letter-spacing-heading)] text-[var(--color-text-primary)]">Markets</h1>
        <p
          className="market-page-summary"
          aria-label={
            coins.length > 0
              ? `${coins.length} listed assets; 24-hour volume ${formattedListedVolume}`
              : isLoading
                ? "Loading 24-hour market volume"
                : "24-hour market volume unavailable"
          }
        >
          {coins.length > 0 && (
            <>
              <span>{coins.length} assets</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>24h vol</span>
          <strong>{coins.length > 0 ? formattedListedVolume : "—"}</strong>
        </p>
      </div>

      <div className="market-controls flex flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-4">
        <div className="market-search-sort flex w-full min-w-0 items-center gap-2 md:w-auto md:flex-1">
          <SearchBar value={search} onChange={setSearch} />

          <div ref={sortMenuRef} className="market-sort-control relative shrink-0">
            <button
              type="button"
              aria-label={sortTriggerLabel}
              title={sortTriggerLabel}
              aria-haspopup="listbox"
              aria-controls={sortMenuOpen ? "market-sort-options" : undefined}
              aria-expanded={sortMenuOpen}
              onClick={() => setSortMenuOpen((open) => !open)}
              className="market-sort-trigger inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2 text-sm font-medium text-[var(--color-text-secondary)] transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] active:scale-[0.99]"
            >
              <span className="market-sort-label">
                <SortDirectionIcon direction={direction} />
                <span>Sort</span>
              </span>
              <svg viewBox="0 0 20 20" aria-hidden="true" className={`size-3.5 shrink-0 text-[var(--color-text-secondary)] transition-transform duration-200 ${sortMenuOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 7.5 5 5 5-5" />
              </svg>
            </button>

            {sortMenuOpen && (
              <div
                id="market-sort-options"
                role="listbox"
                aria-label="Sort coin list"
                className="market-sort-menu absolute end-0 top-full z-30 mt-2 w-56 overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] shadow-[0_14px_28px_rgba(0,0,0,0.32)]"
              >
                {SORT_OPTIONS.map(([value, label], index) => {
                  const isSelected = value === currentSortValue;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        const [key, dir] = value.split(":");
                        update({ sort: key, dir });
                        setSortMenuOpen(false);
                      }}
                      className={[
                        "flex w-full items-center justify-between px-3.5 py-2.5 text-left text-sm font-medium transition-colors duration-200 ease-[cubic-bezier(0.2,0,0,1)]",
                        isSelected
                          ? "bg-[var(--color-accent-muted)] text-[var(--color-accent-text)]"
                          : "bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-hover)]",
                        index !== SORT_OPTIONS.length - 1 && "border-b border-[var(--color-border-subtle)]",
                      ].join(" ")}
                    >
                      <span className="tracking-[-0.01em]">{label}</span>
                      {isSelected && <span aria-hidden="true" className="inline-flex size-5 items-center justify-center rounded-full bg-[var(--color-accent-muted)] text-xs font-bold text-[var(--color-accent-text)]">✓</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="market-controls-tabs min-w-0 md:order-first md:flex-none">
          <TabsBar active={tab} onChange={handleTabChange} />
        </div>
      </div>

      <div id="market-results" role="tabpanel" aria-labelledby={`market-tabs-${tab}`} tabIndex={0} className="space-y-5">
        <Card as="div" variant="outlined" className="market-table-card p-0!">
          <MarketTable
            coins={paginatedCoins}
            sort={{ key: sortKey, direction }}
            onSort={handleSort}
            watchlistedIds={watchlistIds}
            onToggleWatchlist={handleToggleWatchlist}
            loading={isLoading}
            error={isError ? "Could not load market data" : undefined}
            onRetry={refetch}
            emptyMessage={emptyMessage}
          />
        </Card>

        <nav aria-label="Market pagination" className="grid grid-cols-[auto_1fr_auto] items-center gap-3">
          <Button variant="outline" size="sm" className="min-h-11 min-w-11 px-3 text-sm active:scale-[0.98] disabled:opacity-75" disabled={safePage === 1} onClick={() => goToPage(safePage - 1)}>
            Previous
          </Button>
          <span aria-live="polite" aria-atomic="true" className="text-center text-sm font-medium tabular-nums text-[var(--color-text-secondary)]">Page {safePage} of {pageCount}</span>
          <Button variant="outline" size="sm" className="min-h-11 min-w-11 px-3 text-sm active:scale-[0.98] disabled:opacity-75" disabled={safePage >= pageCount} onClick={() => goToPage(safePage + 1)}>
            Next
          </Button>
        </nav>
      </div>
    </section>
  );
}
