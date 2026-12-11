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

  it("labels the chart heading and folds the currency into the subtitle", () => {
    render(<LineChartWidget data={data} />);

    expect(screen.getByRole("heading", { name: /Market trend, 7 days/i })).toBeInTheDocument();
    // The standalone USD pill was removed; the unit now lives in the subtitle.
    expect(screen.getByText("Market cap · USD · 7D")).toBeInTheDocument();
    const timeframeGroup = screen.getByRole("group", { name: "Chart timeframe" });
    expect(timeframeGroup).toHaveClass("h-10", "items-center");
  });

  it("shows a fixed readout with the latest date and value above the plot", () => {
    render(<LineChartWidget data={data} />);

    const readout = screen.getByRole("status");
    expect(readout).toHaveTextContent("$1.05M");
    expect(readout.querySelector("time")).toBeInTheDocument();
  });
});
