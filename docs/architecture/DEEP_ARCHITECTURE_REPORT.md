# Deep Architecture Report

## Scope and evidence

This report describes the checked-in application source and configuration as inspected on 2026-11-07. It does not inspect environment-file contents, deployment secrets, or live external services. Environment variable **names only** are listed below.

Evidence labels:

- **Verified** — directly present in application source or repository files.
- **Not present in inspected source** — searches of application source, API routes, and the dependency manifest found no implementation. This is not a claim about infrastructure outside this repository.
- **Unknown** — the repository has no evidence from which to establish the behavior.

The existing [Graphify graph](../../graphify-out/graph.json) was queried for Supabase, Redis, authentication, API routes, middleware, database clients, external services, and configuration. It has useful frontend-to-fetch-helper call edges, but the service-specific queries did not produce source-backed Supabase, Redis, or authentication relationships. Some query results were unrelated audit-document or image concepts, so they are not treated as runtime integrations. All relationships in this report were checked against source. The graph was not modified or regenerated.

## 1. Executive summary

**Verified:** The application is a Next.js client-facing dashboard for public crypto market data. React Query hooks call two Next.js `GET` route handlers:

1. `/api/coingecko/[...path]` validates path segments, adds the server-side `COINGECKO_API_KEY` header, and proxies to CoinGecko.
2. `/api/defillama/[dataset]` accepts only `protocols` or `chains` and proxies to fixed DeFiLlama URLs.

The UI transforms and caches responses in the browser with React Query. Next fetch revalidation and HTTP cache headers are also configured in the route handlers. The watchlist and theme use Zustand persistence backed by browser `localStorage`; they are not stored in a server database.

**Not present in inspected source:** Supabase clients, database queries or schemas, Redis clients or keys, authentication flows, JWT/session verification, authorization middleware, and custom rate limiting. The repository has no SQL/Prisma schema or migrations and no middleware/proxy source file. Accordingly, no RLS policies or database permissions can be verified.

### Verified dependency overview

| From | To | Status and evidence |
|---|---|---|
| Dashboard, Markets, Discover, Compare, Watchlist, Coin detail and Exchange detail UI | React Query hooks and [`src/lib/api.ts`](../../src/lib/api.ts) | Verified in component imports and hook calls |
| React Query hooks | `/api/coingecko/...` | Verified by URL builders in [`src/lib/api.ts`](../../src/lib/api.ts) and hook query functions |
| React Query hooks | `/api/defillama/{protocols,chains}` | Verified in [`useDefiData.js`](../../src/lib/hooks/useDefiData.js) |
| CoinGecko route | CoinGecko API | Verified by fixed upstream base URL and server-side fetch |
| DeFiLlama route | DeFiLlama API | Verified by fixed dataset-to-URL map |
| Zustand store | Browser `localStorage` key `crypto-dashboard:app-state` | Verified in [`useAppStore.ts`](../../src/lib/store/useAppStore.ts) |
| Application source | Supabase, Redis, database, auth provider | No relationship found in inspected source/dependencies |

## 2. Supabase and database architecture

### Verified findings

- No Supabase client initialization or `@supabase/*` imports exist in the inspected application source.
- No Supabase API routes or server modules were found.
- No database table or schema names are referenced by application code. There are no SQL or Prisma schema/migration files in the repository.
- No `SELECT`, `INSERT`, `UPDATE`, `UPSERT`, or `DELETE` database operations are implemented.
- [`package.json`](../../package.json) does not list a Supabase or database client dependency. This is supporting evidence, not proof about external infrastructure.
- The only durable UI state found is the browser-side Zustand store. It persists theme and watchlist coin IDs, not user accounts or database records.

### Authentication and RLS implications

There is no Supabase Auth integration or other authentication flow in application code. Since there is no repository database schema/client or Supabase configuration, **RLS enablement, policies, grants, and service-role usage are unknown**; no policy should be inferred from the absence of code.

**Conclusion:** There is no verified Frontend → API → Supabase client → database table path in this repository.

## 3. Redis architecture

### Verified findings

- No Redis client initialization, package import, connection string reference, API route, or service module was found in the application source or dependency manifest.
- No Redis `GET`, `SET`, `DEL`, publish/subscribe, or other Redis operation is implemented.
- There are no Redis keys, Redis TTLs, or Redis failure-handling paths to enumerate.
- No custom rate limiter is present.

The cache mechanisms that are present are separate from Redis:

| Mechanism | Behavior |
|---|---|
| React Query | In-memory browser query cache. The provider sets a default `staleTime` of 30 seconds, one retry, and disables refetch-on-window-focus. Individual hooks override stale/refetch/retry settings; many market queries use 60 seconds or 300 seconds. |
| Next.js fetch and response headers | CoinGecko fetch uses `revalidate: 60`; success responses advertise `s-maxage=60, stale-while-revalidate=300`. DeFiLlama fetch uses `revalidate: 300`; successful responses advertise `s-maxage=300, stale-while-revalidate=900`. |
| Browser persistence | Zustand stores `theme` and `watchlistIds` in `localStorage`; this is client-local persistence, not a shared cache. |

Actual shared-cache behavior depends on the runtime/deployment platform and is not verifiable from repository source alone.

## 4. API architecture

### Route handlers

Only two application API route files and two exported HTTP handlers were found. Both export `GET`; no `POST`, `PUT`, `PATCH`, or `DELETE` API handlers were found. Neither route requires a user identity or accepts an application request body.

| Application endpoint | Request and validation | Upstream and response | Error behavior |
|---|---|---|---|
| `GET /api/coingecko/[...path]` | Dynamic path must contain 1–12 segments. Each segment must be nonempty, at most 80 characters, and match the route's alphanumeric/underscore/hyphen pattern. Root must be one of `coins`, `search`, `exchanges`, `simple`, `global`, `ping`, `status`, or `asset_platforms`. The incoming query string is forwarded; no body is used. | Encodes path segments, proxies to `https://api.coingecko.com/api/v3`, and sends `x-cg-demo-api-key` from the server-only environment variable. Success body and content type are passed through. | Invalid path: `400` JSON error. Missing key: `500` generic JSON error. Non-OK upstream: upstream status with a generic JSON error and `no-store`. Fetch exception: `502`. Upstream error/body details are logged only in development. |
| `GET /api/defillama/[dataset]` | Dataset must be exactly `protocols` or `chains` according to a fixed own-property check. No query/body is used. | Maps to `https://api.llama.fi/protocols` or `https://api.llama.fi/v2/chains`. Passes through body, status, and content type. | Unsupported dataset: `404` JSON error. Fetch exception: `502` JSON error. Non-OK upstream status/body are relayed and response caching is disabled. |

Neither route performs application-level authentication or authorization. The CoinGecko key is an upstream service credential, not a user identity token.

### CoinGecko request surface and callers

[`src/lib/api.ts`](../../src/lib/api.ts) centralizes the `/api/coingecko` base URL, query construction, `fetcher`, and `ApiError`. The browser never constructs a direct CoinGecko upstream URL in the inspected UI code.

| UI/data use | Application request built by source | Main caller(s) |
|---|---|---|
| Market list | `GET /api/coingecko/coins/markets` with USD, market-cap ordering, `per_page`, `page`, `sparkline`, and `price_change_percentage=1h,7d`; optionally `ids` | Dashboard, Markets, Discover screener, Compare options, Watchlist |
| Coin detail | `GET /api/coingecko/coins/{id}` with localization/tickers/community/developer data disabled and market data enabled | Coin detail |
| Coin price chart | `GET /api/coingecko/coins/{id}/market_chart` with USD and `days`; adds daily interval for ranges over 90 days | Coin detail and Compare |
| Coin search | `GET /api/coingecko/search?query=...` | A hook exists; no component importer/call was found in the inspected component search |
| Exchange list | `GET /api/coingecko/exchanges?per_page=...&page=...` | Discover |
| Exchange detail | `GET /api/coingecko/exchanges/{id}` | Exchange detail |
| Exchange volume history | `GET /api/coingecko/exchanges/{id}/volume_chart?days=...` | Discover exchange charts and Exchange detail |
| Trending coins | `GET /api/coingecko/search/trending` | Discover |

[`useCoinVolume`](../../src/lib/hooks/useCoinVolume.js#L6) also builds a CoinGecko chart request, but no current component importer/call was found in the inspected component search. It should therefore be considered a defined hook, not a verified live UI flow.

The API route passes upstream data through rather than enforcing a complete response schema. Client parsers validate exchange, trending, DeFi, and volume-chart data in several hooks; market and coin-detail fetches are generally typed/cast rather than fully runtime-validated. `fetcher` converts non-OK responses into `ApiError` and tries to extract an error message.

### DeFiLlama request surface and callers

`DiscoverClient` calls `useDefiProtocols` and `useDefiChains`. The shared hook sends `GET /api/defillama/protocols` or `GET /api/defillama/chains`; client parsers validate the returned protocol/chain fields before use.

### Rate limiting, retries, and error presentation

- There is no server-side rate limiter, per-user quota, or Redis-backed counter.
- CoinGecko upstream `429` responses are returned with their status; many hooks retry when the status is `429` or at least `500`, for up to two retries under the configured predicate. Other hooks use React Query's provider default or default behavior.
- DeFiLlama status responses pass through; its fetch exception maps to `502`.
- UI clients render retryable error states for major market/detail views. Query errors and retry behavior are managed by React Query.
- The request signal is passed to the browser's fetch. The route handlers do not explicitly forward client cancellation or configure an application-level timeout for their upstream fetch.

## 5. Authentication and authorization

### Verified findings

- No login/logout UI or handlers, auth provider/client, user identity model, JWT parser/verifier, cookie-based session implementation, or role/permission checks were found.
- No protected route group or middleware/proxy authorization source file was found.
- Both API routes expose public market-data reads. The only credential in their flow is the server-side CoinGecko API key used to authenticate the dashboard to CoinGecko.
- Watchlist and theme state are local browser preferences. They are not bound to an account and are not synchronized across devices.

**Conclusion:** Authentication and authorization are not implemented in the inspected application. There are no repository-backed session or identity guarantees.

## 6. Environment and configuration dependencies

Only variable names are shown here. No `.env` or other environment-file values were read for this report.

| Variable name | Read by | Configures | Required/optional from code | Runtime side |
|---|---|---|---|---|
| `COINGECKO_API_KEY` | [CoinGecko route](../../src/app/api/coingecko/%5B...path%5D/route.ts) | CoinGecko Demo API request header | Required for successful requests through the CoinGecko route; missing/blank value produces `500` | Server only; not prefixed `NEXT_PUBLIC_` |
| `NODE_ENV` | [CoinGecko route](../../src/app/api/coingecko/%5B...path%5D/route.ts) | Development-only diagnostic logging | Optional for market-data behavior; changes whether diagnostic logs are emitted | Server/runtime-provided |

[`README.md`](../../README.md) instructs local setup through `.env.example`/`.env.local` and Vercel environment configuration for `COINGECKO_API_KEY`; that describes setup guidance, not evidence that any deployment currently has the variable set. No other application environment-variable reads were found under [`src/`](../../src/).

Other relevant, non-environment configuration: [`providers.tsx`](../../src/app/providers.tsx) sets React Query client defaults; [`next.config.mjs`](../../next.config.mjs) permits CoinGecko image hostnames for Next image rendering.

## 7. Important request-flow diagrams

### CoinGecko-backed UI data

```mermaid
flowchart LR
  UI["Dashboard / Markets / Discover / Compare / Watchlist / details"]
  Hooks["React Query hooks"]
  Client["api.ts<br/>URL builders + fetcher + ApiError"]
  Route["GET /api/coingecko/[...path]<br/>path validation"]
  Key["COINGECKO_API_KEY<br/>(server environment)"]
  CG["CoinGecko API"]
  Cache["Next fetch revalidation +<br/>HTTP cache headers"]
  UI --> Hooks --> Client --> Route
  Key --> Route
  Route --> Cache --> CG
  CG --> Route --> Client --> Hooks --> UI
```

### DeFiLlama-backed Discover data

```mermaid
flowchart LR
  Discover["DiscoverClient / DeFi panel"]
  Hooks["useDefiProtocols / useDefiChains"]
  Client["fetcher + client parsers"]
  Route["GET /api/defillama/[dataset]<br/>fixed dataset map"]
  Protocols["DeFiLlama protocols endpoint"]
  Chains["DeFiLlama chains endpoint"]
  Discover --> Hooks --> Client --> Route
  Route --> Protocols
  Route --> Chains
  Protocols --> Route
  Chains --> Route
  Route --> Client --> Hooks --> Discover
```

### Local watchlist and theme persistence

```mermaid
flowchart LR
  UI["Market / Coin detail / Watchlist UI"]
  Store["Zustand useAppStore<br/>theme + watchlistIds"]
  Adapter["safeLocalStorage"]
  Browser["Browser localStorage<br/>crypto-dashboard:app-state"]
  UI --> Store --> Adapter --> Browser
  Browser --> Adapter --> Store --> UI
```

These are source-verified flows. There are no Supabase, Redis, or authentication nodes to add to them.

## 8. Verified dependencies and graph integration

### Verified dependencies

- [`providers.tsx`](../../src/app/providers.tsx) establishes one browser `QueryClient` provider and theme hydration.
- UI components import hooks from [`src/lib/hooks/`](../../src/lib/hooks/); hooks use [`src/lib/api.ts`](../../src/lib/api.ts), React Query, or the direct DeFiLlama route.
- The two route handlers make server-side `fetch` calls to fixed third-party hosts.
- The Zustand store uses `safeLocalStorage`; it does not call an API.

### Graphify evidence and limits

The existing graph contains 596 nodes. The targeted API query returned extracted call edges from UI/hooks to `fetcher` and the API helper module. Those edges agree with source. Supabase/Redis/auth-specific queries did not yield implementation paths; some results were unrelated material from screenshots or audit documents. Such nodes were not treated as proof of running services.

No manually invented graph edges were added. The installed/documented graph workflow builds its graph from corpus extraction; there is no verified source-backed edge to add for Supabase or Redis, and rewriting the existing generated graph would risk presenting unsupported facts. The graph and interactive visualization were therefore left unchanged. This architecture report is the new deliverable and does not trigger a graph rebuild.

## 9. Missing or uncertain relationships

1. **External deployment state:** Whether a production environment has `COINGECKO_API_KEY`, what values it has, and which platform cache semantics apply are not established by source. Values were intentionally not inspected.
2. **External databases/services:** A database, Supabase project, Redis instance, or auth provider could exist outside this repository, but no connection from this application to one is evidenced.
3. **RLS:** No schema/policies/config are available here. RLS status and policy behavior are unknown, not “disabled” by proof.
4. **Upstream response contracts:** The route handlers proxy response bodies. The complete CoinGecko/DeFiLlama schemas and current live behavior are external; client-side types/parsers are only the repository's expected subset.
5. **Defined but not connected hooks:** [`useCoinSearch`](../../src/lib/hooks/useCoinSearch.js#L6) and [`useCoinVolume`](../../src/lib/hooks/useCoinVolume.js#L6) are present, but no current component usage was verified in the component search.
6. **Shared cache:** Cache headers and Next revalidation are verified; actual CDN/cache-provider behavior is deployment-dependent.

## 10. Architectural risks and recommendations

These are recommendations based on the verified implementation, not claims that an exploit or outage has occurred.

1. **Public proxy usage and upstream quota:** Both routes are unauthenticated public reads, and there is no custom rate limit. Keep the DeFiLlama route's fixed dataset map; consider equivalent exact endpoint/query allowlisting for CoinGecko and enforce bounds on query parameters such as pagination. If upstream quotas require it, apply rate limiting at a trusted server/edge layer.
2. **CoinGecko proxy path breadth:** The route checks allowed root segments and segment syntax, then forwards the remaining path and query string. It does not enumerate the exact path/query combinations currently used by UI hooks. An explicit supported-operation allowlist would make the intended public proxy surface clearer and easier to constrain.
3. **Upstream timeout/cancellation:** The server handlers have no explicit timeout or client-disconnect propagation for upstream requests. Consider a bounded timeout/cancellation strategy and consistent upstream error handling if latency or request resource usage becomes material.
4. **Runtime payload validation:** The proxy returns upstream payloads and several consumers rely on static TypeScript types. Extend runtime validation consistently at the API boundary or shared client layer to avoid malformed upstream data reaching rendering logic.
5. **Client-local watchlist:** `localStorage` means preferences are browser-specific, can be cleared, and cannot be recovered or synchronized. If cross-device/account persistence becomes a requirement, add a deliberate authenticated persistence design rather than assuming the current store is server-backed.
6. **No identity boundary:** Since authentication is absent, any future private/user-specific operations must not be added to these public proxy routes without explicit identity and authorization checks.
7. **Observability:** Error responses are intentionally generic; production server logs are limited by current development-only diagnostics. If operational debugging is needed, add structured, redacted server-side telemetry without logging credentials or sensitive request data.
