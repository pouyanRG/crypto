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
    expect(moreButton).toHaveClass("min-h-18");
    expect(moreButton).toHaveClass("w-full");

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

  it("morphs dashboard options into a glass menu and closes it accessibly", () => {
    const { container } = render(<DashboardActionsMenu />);

    const morph = container.querySelector<HTMLDivElement>(".dashboard-glass-menu");
    const menu = container.querySelector<HTMLDivElement>("#dashboard-actions-menu");
    if (!morph || !menu) throw new Error("The dashboard glass menu should render while closed.");
    const trigger = screen.getByRole("button", { name: "Open dashboard options" });

    expect(morph).toHaveAttribute("data-state", "closed");
    expect(morph).toHaveStyle({ width: "38px", height: "38px" });
    expect(trigger).toHaveClass("dashboard-glass-menu__trigger");
    const dots = [...morph.querySelectorAll<SVGCircleElement>(".dashboard-glass-menu__dots circle")];
    expect(dots).toHaveLength(3);
    expect(dots.map((dot) => dot.getAttribute("r"))).toEqual(["2", "2", "2"]);
    expect(dots.every((dot) => dot.getAttribute("fill") === "currentColor" && dot.getAttribute("stroke") === "none")).toBe(true);
    expect(morph.querySelector(".dashboard-glass-menu__dots svg")).toHaveClass("size-6");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(menu).toHaveAttribute("aria-hidden", "true");
    expect(menu).toHaveAttribute("inert");
    expect([...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')].every((item) => item.tabIndex === -1)).toBe(true);

    fireEvent.click(trigger);
    const openMenu = screen.getByRole("menu", { name: "Dashboard options" });
    expect(openMenu).toHaveAttribute("data-state", "open");
    expect(morph).toHaveAttribute("data-state", "open");
    expect(morph).toHaveAttribute("data-direction", "down");
    expect(morph).toHaveStyle({ width: "210px", height: "164px" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("tabindex", "-1");
    expect(openMenu).not.toHaveAttribute("inert");
    expect([...openMenu.querySelectorAll<HTMLElement>('[role="menuitem"]')].every((item) => item.tabIndex === 0 || (item instanceof HTMLButtonElement && item.disabled))).toBe(true);
    expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
      "Watchlist",
      "Export",
      "Light theme",
    ]);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu", { name: "Dashboard options" })).not.toBeInTheDocument();
    expect(menu).toHaveAttribute("data-state", "closed");
    expect(menu).toHaveAttribute("aria-hidden", "true");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveFocus();

    fireEvent.click(screen.getByRole("button", { name: "Open dashboard options" }));
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("menu", { name: "Dashboard options" })).not.toBeInTheDocument();
    expect(menu).toHaveAttribute("data-state", "closed");

    fireEvent.click(screen.getByRole("button", { name: "Open dashboard options" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Switch to light theme" }));

    expect(useAppStore.getState().theme).toBe("light");
    expect(screen.queryByRole("menu", { name: "Dashboard options" })).not.toBeInTheDocument();
    expect(menu).toHaveAttribute("data-state", "closed");
  });

  it("opens the glass menu upward when the trigger is near the viewport bottom", () => {
    const { container } = render(<DashboardActionsMenu />);
    const trigger = screen.getByRole("button", { name: "Open dashboard options" });
    const top = window.innerHeight - 52;
    vi.spyOn(trigger, "getBoundingClientRect").mockReturnValue({
      x: 300,
      y: top,
      top,
      left: 300,
      right: 340,
      bottom: top + 40,
      width: 40,
      height: 40,
      toJSON: () => ({}),
    } as DOMRect);

    fireEvent.click(trigger);

    expect(container.querySelector(".dashboard-glass-menu")).toHaveAttribute("data-direction", "up");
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