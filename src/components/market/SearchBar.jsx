"use client";

import Input from "../ui/Input";

function SearchIcon() {
  return <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="8.75" cy="8.75" r="5.75" /><path d="m13 13 4 4" /></svg>;
}

export default function SearchBar({ value, onChange, placeholder = "Search coins" }) {
  return (
    <div className="market-search min-w-0 flex-1" dir="ltr">
      <Input
        id="market-search"
        type="search"
        dir="ltr"
        aria-label="Search coins"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onClear={() => onChange("")}
        clearLabel="Clear coin search"
        leadingIcon={<SearchIcon />}
        leadingIconPosition="left"
        appearance="polished"
        placeholder={placeholder}
        className="min-h-11 rounded-[var(--radius-md)] bg-[var(--color-bg-elevated)] text-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.02)] placeholder:text-[var(--color-text-secondary)] hover:border-[var(--color-text-muted)]"
      />
    </div>
  );
}