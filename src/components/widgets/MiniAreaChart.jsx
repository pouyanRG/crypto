"use client";

import { Area, AreaChart, YAxis } from "recharts";

/** @param {{ data?: Array<{ value: number }>, color?: string, id?: string, width?: number, height?: number }} props */
export default function MiniAreaChart({ data = [], color = "var(--color-accent)", id = "mini", width = 140, height = 56 }) {
  if (data.length < 2) {
    return <span className="text-xs text-[var(--color-text-muted)]">Chart unavailable</span>;
  }

  return (
    <AreaChart width={width} height={height} data={data} accessibilityLayer={false} margin={{ top: 6, right: 4, bottom: 2, left: 2 }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="55%" stopColor={color} stopOpacity={0.1} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <YAxis hide domain={["dataMin", "dataMax"]} padding={{ top: 4, bottom: 10 }} />
      <Area
        type="monotone"
        dataKey="value"
        stroke={color}
        fill={`url(#${id})`}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        dot={false}
        isAnimationActive={false}
      />
    </AreaChart>
  );
}