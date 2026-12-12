"use client";

import { useMemo, useState } from "react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import Card from "../ui/Card";

const DAY_MS = 24 * 60 * 60 * 1000;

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

function getDate(timestamp) {
  const date = new Date(Number(timestamp));
  return Number.isNaN(date.getTime()) ? null : date;
}

const formatAxisDate = (timestamp, range = "7d") => {
  const date = getDate(timestamp);
  if (!date) return "";
  return new Intl.DateTimeFormat(
    "en-US",
    range === "24h" ? { hour: "numeric" } : { month: "short", day: "numeric" },
  ).format(date);
};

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

function MarketTooltip({ active, payload, label, xKey }) {
  const point = payload?.[0];
  if (!active || !point || point.value == null || !Number.isFinite(Number(point.value))) return null;

  const date = getDate(point.payload?.[xKey] ?? label);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className="min-w-44 rounded-[var(--radius-lg)] border border-white/10 p-3 shadow-[var(--shadow-float)] backdrop-blur-md"
      style={{ backgroundColor: "var(--chart-tooltip)" }}
    >
      <div className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
        <ClockIcon />
        {date ? (
          <time dateTime={date.toISOString()}>
            {new Intl.DateTimeFormat("en-US", {
              month: "short",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            }).format(date)}
          </time>
        ) : (
          <span>Selected point</span>
        )}
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-4">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--color-text-secondary)]">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--color-accent-text)] shadow-[0_0_8px_var(--color-accent)]" />
          {point.name ?? "Market cap"}
        </span>
        <strong className="font-tabular text-sm font-semibold tracking-[-0.02em] text-[var(--color-text-primary)]">
          {formatValue(Number(point.value))}
        </strong>
      </div>
    </div>
  );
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

  const visibleData = useMemo(() => {
    if (range === "7d" || data.length < 2) return data;
    const lastTimestamp = Number(data[data.length - 1]?.[xKey]);
    if (!Number.isFinite(lastTimestamp)) return data;
    const cutoff = lastTimestamp - DAY_MS;
    const slice = data.filter((point) => Number(point[xKey]) >= cutoff);
    return slice.length > 1 ? slice : data.slice(-2);
  }, [data, range, xKey]);

  const activeRange = RANGES.find((item) => item.value === range) ?? RANGES[1];
  const chartLabel = `Market capitalization trend, last ${activeRange.days === 1 ? "24 hours" : "7 days"}`;

  return (
    <Card as="section" aria-labelledby="market-cap-chart-title" className="overflow-hidden !p-4 sm:!p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-md)] border border-white/10 [background-image:var(--gradient-primary-soft)] text-[var(--color-accent-text)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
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
              Market cap · {activeRange.days === 1 ? "24H" : "7D"}
            </p>
          </div>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-2">
          <span
            translate="no"
            className="inline-flex h-10 items-center justify-center rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-glass)] px-3 text-[11px] font-semibold leading-none tracking-[0.06em] text-[var(--color-text-secondary)] backdrop-blur-md"
            title="Values in US dollars"
          >
            USD
          </span>
          <div
            role="group"
            aria-label="Chart timeframe"
            className="inline-flex h-10 items-center gap-0.5 rounded-[var(--radius-pill)] border border-[var(--color-border)] bg-[var(--color-glass)] p-[3px] backdrop-blur-md"
          >
            {RANGES.map((item) => {
              const isActive = item.value === range;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setRange(item.value)}
                  className={`inline-flex h-full min-w-11 items-center justify-center rounded-[var(--radius-pill)] px-2.5 text-[11px] font-semibold leading-none tracking-[0.04em] transition-[background-color,color,box-shadow,transform] duration-200 ease-[var(--ease-standard)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] active:scale-95 ${
                    isActive
                      ? "[background-image:var(--gradient-primary)] text-[var(--color-on-primary)] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-6px_rgba(96,84,132,0.35)]"
                      : "text-[var(--color-text-secondary)] hover:bg-white/5 hover:text-[var(--color-text-primary)]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="h-60 w-full sm:h-72" role="img" aria-label={chartLabel}>
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-sm text-[var(--color-text-secondary)]">
            No chart data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={visibleData} accessibilityLayer={false} margin={{ top: 12, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="market-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.2} />
                  <stop offset="45%" stopColor="var(--color-accent)" stopOpacity={0.08} />
                  <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="market-stroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="var(--color-text-muted)" />
                  <stop offset="55%" stopColor="var(--color-accent)" />
                  <stop offset="100%" stopColor="var(--color-accent-strong)" />
                </linearGradient>
              </defs>
              <XAxis
                dataKey={xKey}
                tickFormatter={(value) => formatAxisDate(value, range)}
                tick={{ fill: "var(--color-text-muted)", fontSize: 10, fontWeight: 500 }}
                tickLine={false}
                axisLine={false}
                minTickGap={44}
                tickMargin={10}
                height={26}
              />
              <YAxis hide domain={["auto", "auto"]} />
              <Tooltip
                content={<MarketTooltip xKey={xKey} />}
                cursor={{ stroke: "rgba(255,255,255,0.18)", strokeWidth: 1 }}
                animationDuration={180}
                animationEasing="cubic-bezier(0.2,0,0,1)"
                isAnimationActive="auto"
              />
              <Area
                type="monotone"
                dataKey={dataKey}
                name="Market cap"
                stroke="url(#market-stroke)"
                fill="url(#market-area)"
                strokeWidth={2}
                dot={false}
                activeDot={{
                  r: 4.5,
                  fill: "var(--color-bg-elevated)",
                  stroke: "var(--color-accent-text)",
                  strokeWidth: 2.5,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
