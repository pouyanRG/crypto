import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ExchangesPanel from "./ExchangesPanel";
import SearchBar from "../market/SearchBar";

vi.mock("../../lib/hooks/useExchangeVolumeCharts", () => ({
  default: () => ({ byId: {} }),
}));

function renderExchangesPanel() {
  return render(
    <ExchangesPanel
      query={{ data: [], isLoading: false, isError: false, isFetching: false, refetch: vi.fn() }}
    />,
  );
}

afterEach(() => {
  cleanup();
  document.body.style.overflow = "";
});

describe("search icons", () => {
  it("renders the magnifying-glass icon in both search boxes at the physical left", () => {
    const { container, rerender } = renderExchangesPanel();
    const exchangeSearch = container.querySelector("#exchange-search");
    expect(exchangeSearch?.className).toContain("pl-10");
    expect(exchangeSearch?.parentElement?.querySelector("span.left-3 svg")).toBeInTheDocument();

    rerender(<SearchBar value="" onChange={vi.fn()} />);
    const marketSearch = container.querySelector("#market-search");
    expect(marketSearch?.className).toContain("pl-10");
    expect(marketSearch?.parentElement?.querySelector("span.left-3 svg")).toBeInTheDocument();
  });
});

describe("ExchangesPanel controls", () => {
  it("shows only a spinner and disables refresh while refreshing", () => {
    render(
      <ExchangesPanel
        query={{ data: [], isLoading: false, isError: false, isFetching: true, refetch: vi.fn() }}
      />,
    );
    const refresh = screen.getByRole("button", { name: "Refresh exchanges" });
    expect(refresh).toBeDisabled();
    expect(refresh).toHaveAttribute("aria-busy", "true");
    expect(refresh.querySelector("svg")).toHaveClass("animate-spin");
    expect(refresh.querySelector(".rounded-full.border-t-transparent")).not.toBeInTheDocument();
  });
});

describe("ExchangesPanel filters", () => {
  it("opens with Rating expanded and closes on Escape, returning focus to Filter", () => {
    renderExchangesPanel();
    const trigger = screen.getByRole("button", { name: "Filters" });

    fireEvent.click(trigger);

    expect(screen.getByRole("dialog", { name: "Filters" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Rating/ })).toHaveAttribute("aria-expanded", "true");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Country/ }));

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: "Filters" })).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("allows one accordion at a time and immediately updates a selected rating", () => {
    renderExchangesPanel();
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));

    fireEvent.click(screen.getByRole("button", { name: /Country/ }));
    expect(screen.getByRole("button", { name: /Country/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: /Rating/ })).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(screen.getByRole("button", { name: /Rating/ }));
    fireEvent.click(screen.getByRole("radio", { name: "High (9–10)" }));

    expect(screen.getByRole("radio", { name: "High (9–10)" })).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: "Filters" })).toHaveTextContent("1");
  });

  it("resets filter values without clearing the search query", () => {
    renderExchangesPanel();
    const search = screen.getByRole("searchbox", { name: "Search exchanges by name or country" });
    fireEvent.change(search, { target: { value: "kraken" } });
    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    fireEvent.click(screen.getByRole("radio", { name: "High (9–10)" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));

    expect(search).toHaveValue("kraken");
    expect(screen.getByRole("radio", { name: "All" })).toHaveAttribute("aria-checked", "true");
  });
});
