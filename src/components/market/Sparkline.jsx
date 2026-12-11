const WIDTH = 64;
const HEIGHT = 28;
const PADDING = 2;

/** Catmull-Rom → cubic bezier: keeps sparklines smooth without overshoot. */
function smoothPath(points) {
  if (points.length < 2) return "";

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;

    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  return path;
}

export default function Sparkline({ data = [], positive = true, className = "h-7 w-16" }) {
  const raw = data.map((point) => point.value).filter(Number.isFinite);
  if (raw.length < 2) return <span className="text-xs text-[var(--color-text-muted)]">–</span>;

  const step = Math.ceil(raw.length / 40);
  const values = raw.filter((_, index) => index % step === 0 || index === raw.length - 1);
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values.map((value, index) => ({
    x: (index / (values.length - 1)) * WIDTH,
    y: HEIGHT - PADDING - ((value - min) / range) * (HEIGHT - PADDING * 2),
  }));
  const color = positive ? "var(--color-up)" : "var(--color-down)";

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      className={className}
      aria-label={positive ? "Positive seven-day trend" : "Negative seven-day trend"}
    >
      <path
        d={smoothPath(points)}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
        opacity="0.35"
        style={{ filter: `drop-shadow(0 0 5px ${color})` }}
      />
      <path
        d={smoothPath(points)}
        fill="none"
        stroke={color}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
