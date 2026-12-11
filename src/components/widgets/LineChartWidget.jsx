"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Card from "../ui/Card";

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
/*7-day sparklines arrive with ~168 hourly points; sampling down to <=60
   keeps the line smooth instead of jagged without changing the data. */
const MAX_POINTS = 60;

const RANGES = [
  { value: "24h", label: "24H", days: 1 },
  { value: "7d", label: "7D", days: 7 },
];

const formatValue = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);

const hourFormatter = new Intl.DateTimeFormat("en-US", { hour: "numeric" });
const dayMonthFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const dayFormatter = new Intl.DateTimeFormat("en-US", { day: "numeric" });
const readoutFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

function getDate(timestamp) {
  const date = new Date(Number(timestamp));
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Evenly spaced time ticks: every 6h for 24H, every 24h for 7D. */
function getTimeTicks(data, xKey, range) {
  if (data.length < 2) return [];
  const min = Number(data[0][xKey]);
  const max = Number(data[data.length - 1][xKey]);
  if (!Number.isFinite(min) || !Number.isFinite(max) || max <= min) return [];
  const step = range === "24h" ? 6 * HOUR_MS : DAY_MS;
  const ticks = [];
  for (let tick = Math.ceil(min / step) * step; tick <= max; tick += step) ticks.push(tick);
  if (ticks.length < 2) return [min, max];
  return ticks;
}

/* 24H shows the hour; 7D shows "Dec 5" on the first tick and bare day
   numbers afterwards so seven labels fit a 360px screen without overlap. */
function formatAxisTick(value, index, ticks, range) {
  const date = getDate(value);
  if (!date) return "";
  if (range === "24h") return hourFormatter.format(date);
  const previous = index > 0 ? getDate(ticks[index - 1]) : null;
  const showMonth = index === 0 || !previous || previous.getMonth() !== date.getMonth();
  return showMonth ? dayMonthFormatter.format(date) : dayFormatter.format(date);
}

function downsample(data, maxPoints) {
  if (data.length <= maxPoints) return data;
  const stride = Math.ceil(data.length / maxPoints);
  return data.filter((_, index) => index % stride === 0 || index === data.length - 1);
}

function ChartIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 16.5 8.5 11l4 4L21 6.5" />
      <path d="M15.5 6.5H21v5.5" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-3.5"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="M10 6v4l2.5 1.5" />
    </svg>
  );
}

/** Floating tooltip — desktop (hover) only; mobile uses the fixed readout. */
function MarketTooltip({ active, payload, label, xKey }) {
  const point = payload?.[0];
  if (!active || !point || point.value == null || !Number.isFinite(Number(point.value))) return null;

  const date = getDate(point.payload?.[xKey] ?? label);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="min-w-40 rounded-[var(--radius-lg)] border border-[var(--color-border)] p-3 shadow-[var(--shadow-float)] backdrop-blur-md"
      style={{ backgroundColor: "var(--chart-tooltip)" }}
    >
      <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
        <ClockIcon />
        {date ? (
          <time dateTime={date.toISOString()}>{readoutFormatter.format(date)}</time>
        ) : (
          <span>Selected point</span>
        )}
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-4">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--color-accent-text)]" />
          {point.name ?? "Market cap"}
        </span>
        <strong className="font-tabular text-sm font-semibold tracking-[-0.02em] text-[var(--color-text-primary)]">
          {formatValue(Number(point.value))}
        </strong>
      </div>
    </div>
  );
}

function HiddenTooltip() {
  return null;
}

/**
 * @param {{
 *   title?: string,
 *   data?: import("../../lib/types").VolumePoint[],
 *   dataKey?: keyof import("../../lib/types").VolumePoint,
 *   xKey?: keyof import("../../lib/types").VolumePoint,
 * }} props
 */
export default function LineChartWidget({
  title = "Market trend",
  data = [],
  dataKey = "value",
  xKey = "timestamp",
}) {
  const [range, setRange] = useState("7d");
  const [activeIndex, setActiveIndex] = useState(null);
  /* Floating tooltip only where there is a real pointer; touch devices get
     the fixed readout above the chart (and no stuck cursor line). The
     widget is loaded with ssr:false, so window exists on first render. */
  const [canHover] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  );

  const selectRange = (value) => {
    setRange(value);
    setActiveIndex(null);
  };

  const visibleData = useMemo(() => {
    let slice = data;
    if (range === "24h" && data.length >= 2) {
      const lastTimestamp = Number(data[data.length - 1]?.[xKey]);
      if (Number.isFinite(lastTimestamp)) {
        const cutoff = lastTimestamp - DAY_MS;
        const trimmed = data.filter((point) => Number(point[xKey]) >= cutoff);
        slice = trimmed.length > 1 ? trimmed : data.slice(-2);
      }
    }
    return downsample(slice, MAX_POINTS);
  }, [data, range, xKey]);

  const activeRange = RANGES.find((item) => item.value === range) ?? RANGES[1];
  const chartLabel = `Market capitalization trend, last ${activeRange.days === 1 ? "24 hours" : "7 days"}`;
  const ticks = useMemo(() => getTimeTicks(visibleData, xKey, range), [visibleData, xKey, range]);
  const activePoint = visibleData[activeIndex] ?? visibleData[visibleData.length - 1] ?? null;

  const handleChartMove = (state) => {
    const index = Number(state?.activeTooltipIndex ?? state?.activeIndex);
    const nextIndex = Number.isInteger(index) && visibleData[index] ? index : null;
    setActiveIndex((current) => (current === nextIndex ? current : nextIndex));
  };

  const getYDomain = ([dataMin, dataMax]) => {
    if (!Number.isFinite(dataMin) || !Number.isFinite(dataMax)) return ["auto", "auto"];
    const padding = Math.max((dataMax - dataMin) * 0.08, Math.abs(dataMax) * 0.002, 1);
    return [dataMin - padding, dataMax + padding];
  };

  return (
    <Card as="section" aria-labelledby="market-cap-chart-title" className="overflow-hidden !p-4 sm:!p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-accent-muted)] text-[var(--color-accent-text)]">
            <ChartIcon />
          </span>
          <div className="min-w-0">
            <h2
              id="market-cap-chart-title"
              aria-label={`${title}, ${activeRange.days === 1 ? "24 hours" : "7 days"}`}
              className="truncate text-[15px] font-semibold leading-tight tracking-[-0.02em] text-[var(--color-text-primary)]"
            >
              {title}
            </h2>
            <p className="mt-0.5 truncate text-[11px] font-medium text-[var(--color-text-muted)]">
              Market cap · USD · {activeRange.days === 1 ? "24H" : "7D"}
            </p>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <div
            role="group"
            aria-label="Chart timeframe"
            className="inline-flex h-10 items-center gap-0.5 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-glass)] p-[3px]"
          >
            {RANGES.map((item) => {
              const isActive = item.value === range;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => selectRange(item.value)}
                  className={`inline-flex h-full min-w-11 items-center justify-center rounded-[var(--radius-pill)] px-2.5 text-[11px] font-semibold leading-none tracking-[0.04em] transition-[background-color,color,transform] duration-200 ease-[var(--ease-standard)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] active:scale-95 ${
                    isActive
                      ? "bg-[var(--color-accent)] text-white"
                      : "text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-hover)] hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Fixed readout above the plot: the mobile replacement for the
          floating tooltip (date + value, like CompareNormalizedChart). */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="mb-3 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-elevated)] px-3 py-2"
      >
        <span className="flex items-center gap-1.5 text-xs font-medium text-[var(--color-text-secondary)]">
          <ClockIcon />
          {activePoint && getDate(activePoint[xKey]) ? (
            <time dateTime={getDate(activePoint[xKey]).toISOString()}>
              {readoutFormatter.format(getDate(activePoint[xKey]))}
            </time>
          ) : (
            <span>—</span>
          )}
        </span>
        <span className="flex items-baseline gap-2 text-xs text-[var(--color-text-secondary)]">
          Market cap
          <strong className="font-tabular text-sm font-semibold text-[var(--color-text-primary)]">
            {activePoint && Number.isFinite(Number(activePoint[dataKey]))
              ? formatValue(Number(activePoint[dataKey]))
              : "—"}
          </strong>
        </span>
      </div>

      <div
        className="h-60 w-full min-w-0 overflow-hidden sm:h-72"
        role="img"
        aria-label={chartLabel}
      >
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-[var(--color-text-secondary)]">
            No chart data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={visibleData}
              accessibilityLayer={false}
              margin={{ top: 12, right: 20, left: 4, bottom: 0 }}
              onMouseMove={handleChartMove}
              onMouseLeave={() => setActiveIndex(null)}
              onTouchMove={handleChartMove}
              onClick={handleChartMove}
            >
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis
                dataKey={xKey}
                type="number"
                scale="time"
                domain={["dataMin", "dataMax"]}
                ticks={ticks}
                interval={0}
                tickFormatter={(value, index) => formatAxisTick(value, index, ticks, range)}
                tick={{ fill: "var(--color-text-muted)", fontSize: 12, fontWeight: 500 }}
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                height={28}
              />
              <YAxis
                tickCount={3}
                tickFormatter={formatValue}
                tick={{ fill: "var(--color-text-muted)", fontSize: 12 }}
                tickLine={false}
                axisLine={false}
                width={52}
                domain={getYDomain}
              />
              {canHover && (
                <Tooltip
                  content={<MarketTooltip xKey={xKey} />}
                  cursor={{ stroke: "var(--color-border-strong)", strokeWidth: 1 }}
                  animationDuration={180}
                  animationEasing="cubic-bezier(0.2,0,0,1)"
                />
              )}
              <Area
                type="monotone"
                dataKey={dataKey}
                name="Market cap"
                stroke="var(--color-accent)"
                fill="var(--color-accent)"
                fillOpacity={0.12}
                strokeWidth={2}
                dot={false}
                activeDot={{
                  r: 4,
                  fill: "var(--color-accent)",
                  stroke: "var(--color-bg-elevated)",
                  strokeWidth: 2,
                }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
