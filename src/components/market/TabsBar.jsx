"use client";

import Tabs from "../ui/Tabs";

const DEFAULT_TABS = [
  { value: "all", label: "All", panelId: "market-results" },
  { value: "trending", label: "Trending", panelId: "market-results" },
  { value: "high_volume", label: "High Volume", panelId: "market-results" },
  { value: "watchlist", label: "Watchlist", panelId: "market-results" },
];

export default function TabsBar({ active = "all", onChange, tabs = DEFAULT_TABS }) {
  return <Tabs
    id="market-tabs"
    ariaLabel="Market filters"
    tabs={tabs}
    active={active}
    onChange={onChange}
    activationMode="automatic"
    appearance="polished"
    className="market-filter-tabs max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
  />;
}