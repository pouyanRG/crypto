import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import DataSourceStatus from "./DataSourceStatus";
import DashboardActionsMenu from "./DashboardActionsMenu";
import Header from "./Header";
import Nav from "./Nav";
import MobileTabBar from "./MobileTabBar";
import ThemeSwitcher from "./ThemeSwitcher";
import { useAppStore } from "../../lib/store/useAppStore";

const { usePathname } = vi.hoisted(() => ({ usePathname: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname,
}));

describe("shared layout", () => {
  beforeEach(() => {
    usePathname.mockReturnValue("/");
    useAppStore.setState({ theme: "dark", watchlistIds: [] });
  });

  afterEach(cleanup);

  it("marks only the exact dashboard route active", () => {
    usePathname.mockReturnValue("/coin/bitcoin");
    render(<Nav />);

    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Markets" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Discover" })).not.toHaveAttribute("aria-current");
  });

  it("marks nested routes active without matching similar prefixes", () => {
    usePathname.mockReturnValue("/market/bitcoin");
    const { rerender } = render(<Nav />);
    expect(screen.getByRole("link", { name: "Markets" })).toHaveAttribute("aria-current", "page");

    usePathname.mockReturnValue("/marketplace");
    rerender(<Nav />);
    expect(screen.getByRole("link", { name: "Markets" })).not.toHaveAttribute("aria-current");
  });

  it("marks the discovery route active", () => {
    usePathname.mockReturnValue("/discover");
    render(<Nav />);

    expect(screen.getByRole("link", { name: "Discover" })).toHaveAttribute("aria-current", "page");
  });

  it("keeps desktop and mobile navigation targets comfortably sized", () => {
    render(<><Nav /><MobileTabBar /></>);

    const desktopNav = screen.getByRole("navigation", { name: "Primary navigation" });
    expect(within(desktopNav).getByRole("link", { name: "Markets" })).toHaveClass("min-h-11");
    expect(within(desktopNav).getByRole("link", { name: "Watchlist" })).toBeInTheDocument();

    const mobileNav = screen.getByRole("navigation", { name: "Mobile navigation" });
    const mobileLinks = within(mobileNav).getAllByRole("link");
    expect(mobileLinks).toHaveLength(4);
    expect(mobileLinks.map((link) => link.textContent)).toEqual(["Dashboard", "Markets", "Discover", "Compare"]);
    expect(mobileLinks.every((link) => link.className.includes("min-h-18"))).toBe(true);
    expect(mobileLinks.every((link) => link.className.includes("w-full"))).toBe(true);

    const moreButton = within(mobileNav).getByRole("button", { name: "More options" });
    expect(moreButton).toHaveClass("trigger");
    expect(moreButton).toHaveAttribute("aria-expanded", "false");

    const activeMobileLink = mobileLinks.find((link) => link.getAttribute("aria-current") === "page");
    expect(activeMobileLink).toBeDefined();
    expect(activeMobileLink).toHaveClass("mobile-tab-link-active");
    expect(activeMobileLink?.querySelector("span[aria-hidden='true']")).toBeNull();
  });

  it("hides the header below the desktop breakpoint", () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <Header />
      </QueryClientProvider>,
    );

    expect(screen.getByRole("banner")).toHaveClass("hidden", "md:block");
  });

  it("morphs dashboard options and supports keyboard navigation and dismissal", () => {
    const { container } = render(<DashboardActionsMenu />);
    const morph = container.querySelector<HTMLElement>(".glass-menu-panel")!;
    const menu = container.querySelector<HTMLElement>("[role=menu]")!;
    const trigger = screen.getByRole("button", { name: "More options" });
    expect(morph).toHaveStyle({ width: "48px", height: "48px" });
    expect([...trigger.querySelectorAll("circle")].map((dot) => [dot.getAttribute("cy"), dot.getAttribute("r")])).toEqual([["6", "2.2"], ["12", "2.2"], ["18", "2.2"]]);
    expect(menu).toHaveAttribute("inert");
    expect(menu).toHaveStyle({ width: "206px", height: "158px" });
    expect(menu).not.toHaveAttribute("data-scroll");
    fireEvent.click(trigger);
    expect(morph).toHaveStyle({ width: "208px", height: "160px" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const watchlist = screen.getByRole("menuitem", { name: "Watchlist" });
    const theme = screen.getByRole("menuitem", { name: "Switch to light theme" });
    expect(watchlist).toHaveFocus();
    expect(screen.getByRole("menuitem", { name: "Export" })).toBeDisabled();
    fireEvent.keyDown(watchlist, { key: "ArrowDown" });
    expect(theme).toHaveFocus();
    fireEvent.keyDown(theme, { key: "ArrowDown" });
    expect(watchlist).toHaveFocus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(menu).toHaveAttribute("inert");
    expect(menu).toHaveStyle({ width: "206px", height: "158px" });
    expect(morph.closest(".glass-menu-slot")).toHaveAttribute("data-closing");
    fireEvent.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("menuitem", { name: "Switch to light theme" }));
    expect(useAppStore.getState().theme).toBe("light");
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("allows keyboard scrolling only when the viewport constrains the menu", () => {
    vi.stubGlobal("innerHeight", 120);
    try {
      const { container } = render(<DashboardActionsMenu />);
      fireEvent.click(screen.getByRole("button", { name: "More options" }));
      const menu = container.querySelector<HTMLElement>("[role=menu]")!;
      const theme = screen.getByRole("menuitem", { name: "Switch to light theme" });
      expect(menu).toHaveAttribute("data-scroll", "true");
      expect(menu).toHaveStyle({ height: "86px" });
      Object.defineProperty(menu, "clientHeight", { value: 86 });
      Object.defineProperty(theme, "offsetTop", { value: 103 });
      Object.defineProperty(theme, "offsetHeight", { value: 48 });
      fireEvent.keyDown(screen.getByRole("menuitem", { name: "Watchlist" }), { key: "ArrowDown" });
      expect(theme).toHaveFocus();
      expect(menu.scrollTop).toBe(65);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("opens inward from the viewport corner and supports RTL", () => {
    const { container } = render(<div dir="rtl"><DashboardActionsMenu /></div>);
    const anchor = container.querySelector<HTMLElement>(".glass-menu-anchor")!;
    const top = window.innerHeight - 54;
    vi.spyOn(anchor, "getBoundingClientRect").mockReturnValue({
      x: 6, y: top, top, left: 6, right: 54, bottom: top + 48, width: 48, height: 48, toJSON: () => ({}),
    } as DOMRect);
    fireEvent.click(screen.getByRole("button", { name: "More options" }));
    const panel = container.querySelector<HTMLElement>(".glass-menu-panel")!;
    expect(panel).toHaveAttribute("data-direction", "up");
    expect(panel).toHaveAttribute("data-side", "left");
    expect(panel).toHaveStyle({ left: "10px", top: "-122px" });
  });

  it("uses the shared menu for mobile navigation and retains its watchlist link", () => {
    render(<MobileTabBar />);
    const trigger = screen.getByRole("button", { name: "More options" });
    fireEvent.click(trigger);
    const link = screen.getByRole("menuitem", { name: "Watchlist" });
    expect(link).toHaveAttribute("href", "/watchlist");
    expect(link.querySelector("svg")).toBeInTheDocument();
    fireEvent.click(link);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();
  });

  it("toggles the persisted theme through the shared store", () => {
    render(<ThemeSwitcher />);
    const button = screen.getByRole("button", { name: "Switch to light theme" });

    fireEvent.click(button);

    expect(useAppStore.getState().theme).toBe("light");
    expect(screen.getByRole("button", { name: "Switch to dark theme" })).toBeInTheDocument();
  });

  it("renders a truthful and accessible market data status", () => {
    render(<DataSourceStatus status="unavailable" />);

    expect(screen.getByText("Market data unavailable")).toHaveAttribute(
      "aria-label",
      "Market data status: Market data unavailable",
    );
  });

  it("shows how recently market data was updated", async () => {
    const updatedAt = Date.now() - 6 * 60 * 1000;
    render(<DataSourceStatus status="live" lastUpdatedAt={updatedAt} />);

    await waitFor(() => {
      expect(screen.getByText("Data delayed")).toBeInTheDocument();
      expect(screen.getByText("Response received 6 min ago")).toBeInTheDocument();
    });
  });

  it("keeps a delayed status visible in compact layouts", () => {
    render(<DataSourceStatus status="stale" compact lastUpdatedAt={Date.now() - 6 * 60 * 1000} />);

    expect(screen.getByRole("status", { name: /Data delayed/ })).toHaveTextContent("Delayed");
  });
});