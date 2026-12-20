"use client";

import { useMemo, useState } from "react";
import useExchangeVolumeCharts from "../../lib/hooks/useExchangeVolumeCharts";
import { filterAndSortExchanges, getCountryOptions } from "../../lib/exchanges";
import { formatCompact } from "../../lib/formatters";
import Button from "../ui/Button";
import Input from "../ui/Input";
import ErrorState from "../ui/ErrorState";
import Select from "../ui/Select";
import ExchangeTable from "./ExchangeTable";
import ExchangeCard from "./ExchangeCard";
import DiscoverStatCard from "./DiscoverStatCard";
import NavIcon from "../layout/NavIcon";

function SearchIcon() {
  return <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="8.75" cy="8.75" r="5.75" /><path d="m13 13 4 4" /></svg>;
}

export default function ExchangesPanel({ query }) {
  const [filters, setFilters] = useState({ query: "", country: "", rating: "all", sortBy: "volume" });
  const [page, setPage] = useState(1);
  const pageSize = 20;
  const { data = [], isLoading, isError, refetch, isFetching } = query;
  const countries = useMemo(() => getCountryOptions(data), [data]);
  const exchanges = useMemo(() => filterAndSortExchanges(data, filters), [data, filters]);
  const ratedExchanges = data.filter((exchange) => exchange.trust_score != null);
  const averageTrustScore = ratedExchanges.length
    ? ratedExchanges.reduce((total, exchange) => total + exchange.trust_score, 0) / ratedExchanges.length
    : null;
  const combinedVolume = data.reduce((total, exchange) => total + exchange.trade_volume_24h_btc, 0);
  const pageCount = Math.max(1, Math.ceil(exchanges.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const visibleExchanges = exchanges.slice((safePage - 1) * pageSize, safePage * pageSize);
  const volumeCharts = useExchangeVolumeCharts(visibleExchanges.map((exchange) => exchange.id));
  const updateFilter = (key, value) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  };

  if (isError) {
    return (
      <ErrorState
        title="Exchange rankings unavailable"
        description="Unable to load exchange volume data. Please try again."
        onRetry={refetch}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <DiscoverStatCard icon="bank" value={isError ? "—" : formatCompact(data.length)} label="Exchanges tracked" loading={isLoading} />
        <DiscoverStatCard icon="barChart" value={isError || !data.length ? "—" : `${formatCompact(combinedVolume)} BTC`} label="24h trading volume" loading={isLoading} />
        <DiscoverStatCard icon="shieldCheck" value={averageTrustScore == null ? "—" : `${averageTrustScore.toFixed(1)}/10`} label="Average trust score" loading={isLoading} />
      </div>

      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <div className="sm:col-span-2 lg:col-span-5 lg:col-start-1 lg:row-start-1">
          <Input
            id="exchange-search"
            aria-label="Search exchanges by name or country"
            placeholder="Search by name or country"
            value={filters.query}
            onChange={(event) => updateFilter("query", event.target.value)}
            onClear={() => updateFilter("query", "")}
            leadingIcon={<SearchIcon />}
            appearance="polished"
            className="min-h-11 bg-[var(--color-surface)] placeholder:text-[var(--color-text-secondary)]"
          />
        </div>
        <div className="grid gap-1.5 lg:col-span-2 lg:col-start-1 lg:row-start-2">
          <Select id="exchange-country" aria-label="Filter by country" leadingIcon={<NavIcon name="globe" className="size-4" />} value={filters.country} onChange={(event) => updateFilter("country", event.target.value)}>
            <option value="">All countries</option>
            {countries.map((country) => <option key={country} value={country}>{country}</option>)}
          </Select>
        </div>
        <div className="grid gap-1.5 lg:col-span-2 lg:col-start-3 lg:row-start-2">
          <Select id="exchange-rating" aria-label="Filter by trust score" leadingIcon={<NavIcon name="star" className="size-4" />} value={filters.rating} onChange={(event) => updateFilter("rating", event.target.value)}>
            <option value="all">All ratings</option>
            <option value="high">High (9-10)</option>
            <option value="medium">Medium (6-8)</option>
            <option value="low">Low (0-5)</option>
          </Select>
        </div>
        <div className="grid gap-1.5 lg:col-span-2 lg:col-start-5 lg:row-start-2">
          <Select id="exchange-sort" aria-label="Sort exchanges" leadingIcon={<NavIcon name="sort" className="size-4" />} value={filters.sortBy} onChange={(event) => updateFilter("sortBy", event.target.value)}>
            <option value="volume">Sort by: 24h volume</option>
            <option value="trust">Trust score</option>
            <option value="name">Name</option>
          </Select>
        </div>
        <Button variant="outline" size="md" className="min-h-11 w-full sm:col-span-2 sm:w-auto lg:col-span-1 lg:col-start-6 lg:row-start-1" onClick={() => refetch()} loading={isFetching}>
          <NavIcon name="refresh" className="size-4" />
          Refresh
        </Button>
      </div>

      <div className="flex flex-col gap-1 text-xs text-[var(--color-text-secondary)] sm:flex-row sm:items-center sm:justify-between sm:gap-2 sm:text-sm">
        <p>{isLoading ? "Loading exchanges…" : `${exchanges.length} exchanges`}</p>
        <p>Volume is shown in BTC · refreshes every five minutes</p>
      </div>

      {isLoading ? (
        <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
          Loading exchanges…
        </p>
      ) : visibleExchanges.length === 0 ? (
        <p className="py-8 text-center text-sm text-[var(--color-text-muted)]">
          No exchanges match these filters.
        </p>
      ) : (
        <>
          <div className="hidden md:block">
            <ExchangeTable exchanges={visibleExchanges} startIndex={(safePage - 1) * pageSize} volumeCharts={volumeCharts} />
          </div>
          <ul className="divide-y divide-[var(--color-border)] md:hidden">
            {visibleExchanges.map((exchange) => <ExchangeCard key={exchange.id} exchange={exchange} chart={volumeCharts.byId?.[exchange.id]} />)}
          </ul>
        </>
      )}

      {exchanges.length > pageSize && (
        <div className="flex items-center justify-between gap-3">
          <Button variant="outline" size="sm" disabled={safePage === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</Button>
          <span className="text-sm text-[var(--color-text-muted)]">Page {safePage} of {pageCount}</span>
          <Button variant="outline" size="sm" disabled={safePage >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</Button>
        </div>
      )}
    </div>
  );
}

