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

  it("hides the Market Overview title visually but keeps it for assistive tech", () => {
    render(<MarketHero marketCap={1_700_000_000_000} marketCapChange={1.82} coins={coins} />);

    const heading = screen.getByRole("heading", { level: 1, name: "Market Overview" });
    expect(heading).toHaveClass("sr-only");
    expect(heading).not.toHaveClass("dashboard-title");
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
    expect(screen.getByText("$50B")).toBeInTheDocument();
    expect(screen.getByText("Assets tracked").nextElementSibling).toHaveTextContent("2");
  });

  it("places the account button and actions first, above the smaller market status row", () => {
    const { container } = render(
      <MarketHero marketCap={1_700_000_000_000} marketCapChange={1.82} coins={coins} status="live" />,
    );

    const topbar = container.querySelector(".dashboard-topbar");
    const titleRow = container.querySelector(".dashboard-title-row");
    const metaRow = container.querySelector(".dashboard-meta-row");
    expect(topbar?.firstElementChild).toBe(titleRow);
    expect(topbar?.children[1]).toBe(metaRow);
    expect(metaRow).toContainElement(screen.getByRole("status", { name: "Market data status: Live market" }));
    expect(titleRow).toContainElement(screen.getByRole("heading", { level: 1, name: "Market Overview" }));
    expect(screen.getByRole("button", { name: "More options" }).closest(".dashboard-floating-controls")).toBeInTheDocument();
  });

  it("drops the portfolio eyebrow copy from the hero", () => {
    render(<MarketHero marketCap={1_700_000_000_000} marketCapChange={1.82} coins={coins} status="live" />);

    expect(screen.queryByText("Portfolio overview")).not.toBeInTheDocument();
  });

  it("mirrors the kebab button with a sign-in action for signed-out visitors", () => {
    const { container } = render(
      <MarketHero marketCap={1_700_000_000_000} marketCapChange={1.82} coins={coins} status="live" />,
    );

    const account = screen.getByRole("link", { name: "Sign in" });
    const leftSlot = account.closest(".dashboard-title-side");
    expect(leftSlot).toContainElement(account);
    expect(account).toHaveAttribute("href", "/login");
    expect(account).toHaveClass("dashboard-account-action");
  });

  it("renders the header inside the summary sheet above the body content", () => {
    const { container } = render(
      <MarketHero marketCap={1_700_000_000_000} marketCapChange={1.82} coins={coins} status="live" />,
    );

    const sheet = container.querySelector(".market-summary");
    const topbar = container.querySelector(".dashboard-topbar");
    const body = container.querySelector(".market-summary-body");

    expect(sheet?.firstElementChild).toBe(topbar);
    expect(sheet?.children[1]).toBe(body);
    expect(topbar).toContainElement(screen.getByRole("heading", { level: 1, name: "Market Overview" }));
    expect(body).toContainElement(screen.getByRole("link", { name: /Review opportunities/i }));
  });

  it("formats fractional compact volume with a dollar sign and no trailing zero", () => {
    const fractionalCoins: MarketCoin[] = [
      { ...coins[0], total_volume: 60_500_000_000 },
      { ...coins[1], total_volume: 35_300_000_000 },
    ];
    render(<MarketHero marketCap={1_700_000_000_000} marketCapChange={-1.2} coins={fractionalCoins} />);

    expect(screen.getByText("$95.8B")).toBeInTheDocument();
  });

  it("balances the primary CTA label between a sparkle icon slot and arrow container", () => {
    render(<MarketHero marketCap={1_700_000_000_000} marketCapChange={1.82} coins={coins} />);

    const cta = screen.getByRole("link", { name: /Review opportunities/i });
    expect(cta.querySelector(".market-hero-cta-icon")).toBeInTheDocument();
    expect(cta.querySelector(".market-hero-cta-label")).toHaveTextContent("Review opportunities");
    expect(cta.querySelector(".market-hero-cta-arrow")).toBeInTheDocument();
  });
});
