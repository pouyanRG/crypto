import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import MarketHero from "./MarketHero";
import { useAppStore } from "../../lib/store/useAppStore";
import type { MarketCoin } from "../../lib/types";

const coins: MarketCoin[] = [
  { id: "bitcoin", name: "Bitcoin", symbol: "btc", current_price: 68000, market_cap: 1_300_000_000_000, market_cap_rank: 1, total_volume: 32_000_000_000, price_change_percentage_24h: 2.4 },
  { id: "ethereum", name: "Ethereum", symbol: "eth", current_price: 3400, market_cap: 400_000_000_000, market_cap_rank: 2, total_volume: 18_000_000_000, price_change_percentage_24h: -1.1 },
];

describe("MarketHero", () => {
  beforeEach(() => {
    useAppStore.setState({ theme: "dark", watchlistIds: [] });
  });

  afterEach(cleanup);

  it("uses a compact heading instead of the old oversized title", () => {
    render(<MarketHero marketCap={1_700_000_000_000} marketCapChange={1.82} coins={coins} />);

    expect(screen.getByRole("heading", { level: 1, name: "Market Overview" })).toBeInTheDocument();
    expect(screen.queryByText(/Tracked crypto market snapshot/i)).not.toBeInTheDocument();
  });

  it("announces the market data status", () => {
    render(<MarketHero marketCap={1_700_000_000_000} marketCapChange={1.82} coins={coins} status="live" />);

    expect(screen.getByRole("status", { name: "Market data status: Live market" })).toHaveTextContent("Live market");
  });

  it("links the gradient call to action to the market screen", () => {
    render(<MarketHero marketCap={1_700_000_000_000} marketCapChange={-0.4} coins={coins} />);

    const cta = screen.getByRole("link", { name: /Review opportunities/i });
    expect(cta).toHaveAttribute("href", "/market");
  });

  it("summarises market cap, volume and tracked assets", () => {
    render(<MarketHero marketCap={1_700_000_000_000} marketCapChange={1.82} coins={coins} />);

    expect(screen.getByText(/^\$1\.7\d?T$/)).toBeInTheDocument();
    expect(screen.getByText("50B")).toBeInTheDocument();
    expect(screen.getByText("Assets tracked").nextElementSibling).toHaveTextContent("2");
  });
});
