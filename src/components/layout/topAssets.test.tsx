import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import TopAssets from "./TopAssets";

const coins = [
  { id: "bitcoin", name: "Bitcoin", symbol: "btc", market_cap_rank: 1, current_price: 67432.10, price_change_percentage_24h: 1.65, price_change_percentage_7d_in_currency: 2, sparkline_in_7d: { price: [1, 2, 3] } },
  { id: "ethereum", name: "Ethereum", symbol: "eth", market_cap_rank: 2, current_price: 3482.60, price_change_percentage_24h: .82, price_change_percentage_7d_in_currency: 1, sparkline_in_7d: { price: [3, 4, 5] } },
  { id: "tether", name: "Tether", symbol: "usdt", market_cap_rank: 3, current_price: 1.0001, price_change_percentage_24h: .01, price_change_percentage_7d_in_currency: 1, sparkline_in_7d: { price: [1, 2, 3] } },
  { id: "usd-coin", name: "USD Coin", symbol: "usdc", market_cap_rank: 4, current_price: .9998, price_change_percentage_24h: -.02, price_change_percentage_7d_in_currency: -1, sparkline_in_7d: { price: [3, 2, 1] } },
  { id: "solana", name: "Solana", symbol: "sol", market_cap_rank: 5, current_price: 140, price_change_percentage_24h: null, sparkline_in_7d: { price: [] } },
];

describe("TopAssets", () => {
  afterEach(cleanup);

  it("shows the reference layout with four real assets and their market data", () => {
    render(<TopAssets coins={coins} status="stale" />);
    expect(screen.getByRole("heading", { name: "Top assets" })).toBeInTheDocument();
    expect(screen.getByText("Leading crypto by market cap")).toBeInTheDocument();
    expect(screen.getByText("Delayed")).toBeInTheDocument();
    expect(screen.getByText("7D TREND")).toBeInTheDocument();
    const list = screen.getByRole("list", { name: "Top assets" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    expect(screen.getByText("Bitcoin").closest(".top-assets-identity")).toHaveTextContent("BTC · #1");
    expect(screen.getByText("$67,432.10")).toBeInTheDocument();
    expect(screen.getByText("$1.0001")).toBeInTheDocument();
    expect(screen.getByText("$0.9998")).toBeInTheDocument();
    expect(screen.getByText("-0.02%")).toHaveClass("is-down");
    expect(screen.getByText("Bitcoin").closest("a")).toHaveAttribute("href", "/coin/bitcoin");
    expect(within(list).getAllByRole("img", { name: "Positive seven-day trend" })).toHaveLength(3);
    expect(within(list).getByRole("img", { name: "Negative seven-day trend" })).toBeInTheDocument();
    expect(screen.queryByText("Solana")).not.toBeInTheDocument();
  });

  it("expands and collapses the actual assets without fabricating missing data", () => {
    const { container } = render(<TopAssets coins={coins} />);
    const button = screen.getByRole("button", { name: "View all" });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Solana")).toBeInTheDocument();
    expect(screen.getByLabelText("Seven-day trend unavailable")).toBeInTheDocument();
    const card = container.querySelector<HTMLElement>(".top-assets")!;
    card.scrollIntoView = vi.fn();
    fireEvent.click(screen.getByRole("button", { name: "View less" }));
    expect(card.scrollIntoView).toHaveBeenCalled();
    expect(screen.queryByText("Solana")).not.toBeInTheDocument();
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("does not show a view-all control when there are no additional assets", () => {
    render(<TopAssets coins={coins.slice(0, 4)} />);
    expect(screen.queryByRole("button", { name: "View all" })).not.toBeInTheDocument();
  });
});
