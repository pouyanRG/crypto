"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import useExchangeVolumeCharts from "../../lib/hooks/useExchangeVolumeCharts";
import { filterAndSortExchanges, getCountryOptions } from "../../lib/exchanges";
import { formatCompact } from "../../lib/formatters";
import Button from "../ui/Button";
import Input from "../ui/Input";
import ErrorState from "../ui/ErrorState";
import ExchangeTable from "./ExchangeTable";
import ExchangeCard from "./ExchangeCard";
import DiscoverStatCard from "./DiscoverStatCard";
import NavIcon from "../layout/NavIcon";

function SearchIcon() {
  return <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="8.75" cy="8.75" r="5.75" /><path d="m13 13 4 4" /></svg>;
}

function FilterIcon() {
  return <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><path d="M3 5h14M5.5 10h9M8 15h4" /></svg>;
}

function ChevronIcon({ expanded }) {
  return (
    <svg viewBox="0 0 20 20" className={`size-4 shrink-0 transition-transform duration-[180ms] motion-reduce:transition-none ${expanded ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 7.5 5 5 5-5" />
    </svg>
  );
}

function FilterAccordion({ section, title, value, options, expanded, onToggle, onSelect, headerRef, listClassName = "" }) {
  const optionRefs = useRef([]);
  const panelId = `exchange-filter-${section}-options`;
  const activeLabel = options.find((option) => option.value === value)?.label ?? "";
  const isNonDefault = value !== options[0]?.value;

  const handleOptionKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") nextIndex = (index + 1) % options.length;
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") nextIndex = (index - 1 + options.length) % options.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = options.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const next = options[nextIndex];
    onSelect(next.value);
    optionRefs.current[nextIndex]?.focus();
  };

  return (
    <section className="border-t border-[var(--color-border)]">
      <button
        ref={headerRef}
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex min-h-12 w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
      >
        <span className="font-semibold text-[var(--color-text-primary)]">{title}</span>
        <span className="ms-auto flex min-w-0 items-center gap-2">
          <span className={`truncate text-[13px] ${isNonDefault ? "font-bold text-[var(--color-accent-text)]" : "font-normal text-[var(--color-text-muted)]"}`}>{activeLabel}</span>
          <ChevronIcon expanded={expanded} />
        </span>
      </button>
      {expanded && (
        <div id={panelId} role="radiogroup" aria-label={title} className={`exchange-filter-options pb-2 ${listClassName}`}>
          {options.map((option, index) => {
            const selected = option.value === value;
            return (
              <button
                key={option.value}
                ref={(element) => { optionRefs.current[index] = element; }}
                type="button"
                role="radio"
                aria-checked={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onSelect(option.value)}
                onKeyDown={(event) => handleOptionKeyDown(event, index)}
                className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-[var(--radius-sm)] px-3 text-start text-sm text-[var(--color-text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] motion-reduce:transition-none ${selected ? "bg-[var(--color-accent-muted)] text-[var(--color-accent-text)]" : "hover:bg-[var(--color-surface-hover)]"}`}
              >
                <span>{option.label}</span>
                {selected && <span aria-hidden="true" className="font-semibold">✓</span>}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}

const RATING_OPTIONS = [
  { value: "all", label: "All" },
  { value: "high", label: "High (9–10)" },
  { value: "medium", label: "Medium (6–<9)" },
  { value: "low", label: "Low (<6)" },
];
const SORT_OPTIONS = [
  { value: "volume", label: "24h volume" },
  { value: "trust", label: "Trust score" },
  { value: "name", label: "Name" },
];

export default function ExchangesPanel({ query }) {
  const [filters, setFilters] = useState({ query: "", country: "", rating: "all", sortBy: "volume" });
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [openSection, setOpenSection] = useState("rating");
  const filterMenuRef = useRef(null);
  const filterTriggerRef = useRef(null);
  const filterDialogRef = useRef(null);
  const sectionHeaderRefs = useRef({});
  const activeFilterCount = Number(Boolean(filters.country)) + Number(filters.rating !== "all") + Number(filters.sortBy !== "volume");
  const pageSize = 20;

  const closeFilters = useCallback(() => {
    setFiltersOpen(false);
    filterTriggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!filtersOpen) return undefined;
    sectionHeaderRefs.current[openSection]?.focus();

    const handlePointerDown = (event) => {
      if (!filterMenuRef.current?.contains(event.target)) closeFilters();
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeFilters();
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [filtersOpen, openSection, closeFilters]);

  useLayoutEffect(() => {
    if (!filtersOpen || !filterTriggerRef.current || !filterDialogRef.current) return;
    const trigger = filterTriggerRef.current.getBoundingClientRect();
    const panel = filterDialogRef.current.getBoundingClientRect();
    filterDialogRef.current.style.setProperty("--filter-origin-x", `${trigger.left + trigger.width / 2 - panel.left}px`);
    filterDialogRef.current.style.setProperty("--filter-origin-y", `${trigger.top + trigger.height / 2 - panel.top}px`);
  }, [filtersOpen]);

  useEffect(() => {
    if (!filtersOpen || typeof window.matchMedia !== "function" || !window.matchMedia("(max-width: 639px)").matches) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [filtersOpen]);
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
  const countryOptions = useMemo(
    () => [{ value: "", label: "All countries" }, ...countries.map((country) => ({ value: country, label: country }))],
    [countries],
  );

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
      <div className="flex items-center gap-2">
        <div className="market-search min-w-0 flex-1" dir="ltr">
          <Input
            id="exchange-search"
            type="search"
            dir="ltr"
            aria-label="Search exchanges by name or country"
            placeholder="Search by name or country"
            clearLabel="Clear exchange search"
            value={filters.query}
            onChange={(event) => updateFilter("query", event.target.value)}
            onClear={() => updateFilter("query", "")}
            leadingIcon={<SearchIcon />}
            leadingIconPosition="left"
            appearance="polished"
            className="min-h-11 rounded-[var(--radius-md)] bg-[var(--color-bg-elevated)] text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.02)] placeholder:text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]"
          />
        </div>
        <div ref={filterMenuRef} className="relative shrink-0">
          <Button
            ref={filterTriggerRef}
            variant="ghost"
            size="icon"
            aria-label="Filters"
            aria-expanded={filtersOpen}
            aria-haspopup="dialog"
            aria-controls="exchange-filters"
            onClick={() => (filtersOpen ? closeFilters() : setFiltersOpen(true))}
            className="exchange-filter-trigger relative size-12 rounded-full border border-[var(--color-border)] bg-[var(--color-glass-strong)] text-[var(--color-text-primary)] shadow-[var(--shadow-float)] backdrop-blur-xl hover:bg-[var(--color-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
          >
            <FilterIcon />
            {activeFilterCount > 0 && <span className="absolute -end-1 -top-1 inline-flex size-5 items-center justify-center rounded-full bg-[var(--color-accent)] text-[11px] font-bold text-[var(--color-on-primary)]">{activeFilterCount}</span>}
          </Button>
          {filtersOpen && (
            <>
              <button
                type="button"
                aria-label="Close filters"
                className="exchange-filter-backdrop fixed inset-0 z-40 bg-black/45 sm:hidden"
                onClick={closeFilters}
              />
              <div
                ref={filterDialogRef}
                id="exchange-filters"
                role="dialog"
                aria-label="Filters"
                className="exchange-filter-dialog fixed start-3 end-3 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] z-50 h-[min(75dvh,34rem)] max-h-[min(75dvh,34rem)] overflow-y-auto rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-elevated)] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_20px_50px_rgba(0,0,0,0.4)] sm:absolute sm:start-auto sm:bottom-auto sm:end-0 sm:top-full sm:mt-2 sm:h-auto sm:max-h-[min(75vh,34rem)] sm:w-[21rem] sm:overflow-visible sm:p-5"
              >
                <div className="flex min-h-11 items-center justify-between gap-3">
                  <h2 className="text-sm font-semibold text-[var(--color-text-primary)]">Filters</h2>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="min-h-11 px-2 text-[var(--color-accent-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
                    onClick={() => {
                      setFilters((current) => ({ ...current, country: "", rating: "all", sortBy: "volume" }));
                      setPage(1);
                    }}
                  >
                    Reset
                  </Button>
                </div>
                <FilterAccordion
                  section="country"
                  title="Country"
                  value={filters.country}
                  options={countryOptions}
                  expanded={openSection === "country"}
                  headerRef={(element) => { sectionHeaderRefs.current.country = element; }}
                  onToggle={() => setOpenSection((current) => current === "country" ? "" : "country")}
                  onSelect={(value) => updateFilter("country", value)}
                  listClassName="max-h-[190px] overflow-y-auto"
                />
                <FilterAccordion
                  section="rating"
                  title="Rating"
                  value={filters.rating}
                  options={RATING_OPTIONS}
                  expanded={openSection === "rating"}
                  headerRef={(element) => { sectionHeaderRefs.current.rating = element; }}
                  onToggle={() => setOpenSection((current) => current === "rating" ? "" : "rating")}
                  onSelect={(value) => updateFilter("rating", value)}
                />
                <FilterAccordion
                  section="sort"
                  title="Sort by"
                  value={filters.sortBy}
                  options={SORT_OPTIONS}
                  expanded={openSection === "sort"}
                  headerRef={(element) => { sectionHeaderRefs.current.sort = element; }}
                  onToggle={() => setOpenSection((current) => current === "sort" ? "" : "sort")}
                  onSelect={(value) => updateFilter("sortBy", value)}
                />
              </div>
            </>
          )}
        </div>
        <Button variant="ghost" size="icon" className="size-12 shrink-0 rounded-full border border-[var(--color-border)] bg-[var(--color-glass-strong)] text-[var(--color-text-primary)] shadow-[var(--shadow-float)] backdrop-blur-xl hover:bg-[var(--color-surface-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]" aria-label="Refresh exchanges" aria-busy={isFetching || undefined} disabled={isFetching} onClick={() => refetch()}>
          {isFetching ? (
            <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none" />
          ) : (
            <NavIcon name="refresh" className="size-5" />
          )}
        </Button>
      </div>


      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <DiscoverStatCard icon="bank" value={isError ? "—" : formatCompact(data.length)} label="Exchanges tracked" loading={isLoading} />
        <DiscoverStatCard icon="barChart" value={isError || !data.length ? "—" : `${formatCompact(combinedVolume)} BTC`} label="24h trading volume" loading={isLoading} />
        <DiscoverStatCard icon="shieldCheck" value={averageTrustScore == null ? "—" : `${averageTrustScore.toFixed(1)}/10`} label="Average trust score" loading={isLoading} />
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

