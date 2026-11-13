create table public.watchlist_items (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  coin_id text not null check (coin_id ~* '^[a-z0-9][a-z0-9_-]*$' and length(coin_id) <= 80),
  created_at timestamptz not null default now(),
  primary key (user_id, coin_id)
);

alter table public.watchlist_items enable row level security;

create policy "read own watchlist" on public.watchlist_items
  for select using (auth.uid() = user_id);
create policy "add to own watchlist" on public.watchlist_items
  for insert with check (auth.uid() = user_id);
create policy "remove from own watchlist" on public.watchlist_items
  for delete using (auth.uid() = user_id);

create table public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  coin_id text not null check (coin_id ~* '^[a-z0-9][a-z0-9_-]*$' and length(coin_id) <= 80),
  direction text not null check (direction in ('above', 'below')),
  target_price numeric not null check (target_price > 0),
  active boolean not null default true,
  triggered_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.price_alerts enable row level security;

create policy "manage own alerts" on public.price_alerts
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
