"use client";

import useExchanges from "../../lib/hooks/useExchanges";
import ExchangesPanel from "./ExchangesPanel";

export default function ExchangesPageClient() {
  const exchangesQuery = useExchanges();

  return (
    <section className="space-y-4" aria-labelledby="exchanges-page-title">
      <header className="space-y-2">
        <h1 id="exchanges-page-title" className="text-2xl font-semibold tracking-[-0.03em] text-[var(--color-text-primary)] sm:text-[2rem]">
          Exchanges
        </h1>
        <p className="text-sm leading-6 text-[var(--color-text-secondary)] sm:text-base">
          Compare exchange listings by trading volume, trust score, and country.
        </p>
      </header>
      <ExchangesPanel query={exchangesQuery} />
    </section>
  );
}
