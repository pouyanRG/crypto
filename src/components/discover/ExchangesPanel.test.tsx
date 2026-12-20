import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import ExchangesPanel from "./ExchangesPanel";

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

describe("ExchangesPanel filters", () => {
  it("opens with Rating expanded and closes on Escape, returning focus to Filter", () => {
    renderExchangesPanel();
    const trigger = screen.getByRole("button", { name: "Filters" });

    fireEvent.click(trigger);

    expect(screen.getByRole("dialog", { name: "Filters" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Rating/ })).toHaveAttribute("aria-expanded", "true");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Rating/ }));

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
