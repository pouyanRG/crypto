import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import LineChartWidget from "./LineChartWidget";
import type { VolumePoint } from "../../lib/types";

const now = Date.now();
const data: VolumePoint[] = Array.from({ length: 48 }, (_, index) => ({
  timestamp: now - (47 - index) * 60 * 60 * 1000,
  value: 1_000_000 + index * 1000,
}));

describe("LineChartWidget", () => {
  afterEach(cleanup);

  it("exposes pill timeframe controls with the full week selected by default", () => {
    render(<LineChartWidget data={data} />);

    expect(screen.getByRole("button", { name: "7D" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "24H" })).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(screen.getByRole("button", { name: "24H" }));

    expect(screen.getByRole("button", { name: "24H" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "7D" })).toHaveAttribute("aria-pressed", "false");
  });

  it("labels the chart heading without duplicating the dashboard hero", () => {
    render(<LineChartWidget data={data} />);

    expect(screen.getByRole("heading", { name: /Market trend, 7 days/i })).toBeInTheDocument();
    const usdPill = screen.getByText("USD");
    const timeframeGroup = screen.getByRole("group", { name: "Chart timeframe" });
    expect(usdPill).toHaveClass("h-10", "items-center");
    expect(timeframeGroup).toHaveClass("h-10", "items-center");
  });
});
