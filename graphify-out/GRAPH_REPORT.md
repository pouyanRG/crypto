# Graph Report - crypto-dashboard  (2026-11-07)

## Corpus Check
- Corpus is ~29,734 words - fits in a single context window. You may not need a graph.

## Summary
- 596 nodes · 1366 edges · 74 communities (23 shown, 51 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 10 edges (avg confidence: 0.85)
- Token cost: unavailable (semantic agent usage was not exposed; cost.json 0/0 values are placeholders, not measured usage)

## Community Hubs (Navigation)
- API and Data Fetching
- Application Shell and Styles
- Shared React Components
- Cryptocurrency Brand Assets
- Discover and Screener
- Exchange Details
- Market Overview
- Charts and Coin Statistics
- Dashboard Data Freshness
- React Testing Setup
- TypeScript Configuration
- Enterprise UI Roadmap
- Coin Details
- Reliability and User Rights
- Data Table Components
- Safe Release Pipeline
- Dashboard UX Audit
- Deployment Configuration
- Project Scripts and Tests
- Graphify Documentation
- ESLint Configuration
- Agent Workflow Policies
- Next.js Instructions
- Vitest Configuration
- CoinGecko Proxy Route
- Dataset API Route
- Next.js Configuration
- Test Setup
- PostCSS Configuration
- ApxUSD Logo
- Dai Token Logo
- Bitcoin Token Logo
- Bitcoin Cash Logo
- BNB Token Logo
- Zcash Token Logo
- Curve Finance Logo
- Ethereum Classic Logo
- Ethereum Logo
- Audience Age Chart
- Bounce Rate Metrics
- Conversion Metrics
- Geographic Audience Map
- Google Analytics Dashboard
- Device Usage Breakdown
- Traffic Overview
- Signup Conversion Metrics
- Traffic Source Breakdown
- Bitcoin Market Metrics
- BNB Market Metrics
- Crypto Market Dashboard
- Ethereum Market Metrics
- Solana Market Metrics
- Tether Market Metrics
- TRON Market Metrics
- USD Coin Market Metrics
- XRP Market Metrics
- Gram Brand Icon
- Internet Computer Logo
- Litecoin Logo
- Tether Token Emblem
- PayPal USD Logo
- Rain One Brand Icon
- Ripple USD Logo
- Shiba Inu Logo
- Solana Logo
- Tether Logo
- Uniswap Logo
- USD Coin Logo
- XRP Logo
- File Icon
- Globe Icon
- Next.js Logo
- Vercel Logo
- Window Icon

## God Nodes (most connected - your core abstractions)
1. `Card()` - 28 edges
2. `fetcher()` - 26 edges
3. `Button()` - 25 edges
4. `NavIcon()` - 22 edges
5. `react` - 20 edges
6. `ErrorState()` - 20 edges
7. `Skeleton()` - 20 edges
8. `next` - 19 edges
9. `clsx` - 18 edges
10. `@tanstack/react-query` - 17 edges

## Surprising Connections (you probably didn't know these)
- `formatUsdPrice()` --calls--> `formatPrice()`  [EXTRACTED]
  src/components/coin/CoinStats.jsx → src/lib/formatters.ts
- `CompareClient()` --indirect_call--> `normalizeChartData()`  [INFERRED]
  src/components/compare/CompareClient.jsx → src/lib/api.ts
- `CoinDetailPage()` --calls--> `CoinDetailClient()`  [EXTRACTED]
  src/app/coin/[id]/page.jsx → src/components/coin/CoinDetailClient.jsx
- `ComparePage()` --calls--> `CompareClient()`  [EXTRACTED]
  src/app/compare/page.jsx → src/components/compare/CompareClient.jsx
- `ExchangeDetailPage()` --calls--> `ExchangeDetailClient()`  [EXTRACTED]
  src/app/discover/exchange/[id]/page.jsx → src/components/discover/ExchangeDetailClient.jsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Enterprise UI Roadmap Phases 0 through 6** — enterprise_ui_roadmap_4721801f_plan_phase_0_ui_audit_and_definition_of_done, enterprise_ui_roadmap_4721801f_plan_phase_1_design_tokens, enterprise_ui_roadmap_4721801f_plan_phase_2_ui_primitives, enterprise_ui_roadmap_4721801f_plan_phase_3_application_shell, enterprise_ui_roadmap_4721801f_plan_phase_4_dashboard_and_pages, enterprise_ui_roadmap_4721801f_plan_phase_5_hero_charts_and_microcopy, enterprise_ui_roadmap_4721801f_plan_phase_6_qa_accessibility_and_theme [EXTRACTED 1.00]

## Communities (74 total, 51 thin omitted)

### Community 0 - "API and Data Fetching"
Cohesion: 0.09
Nodes (45): @tanstack/react-query, API_BASE_URL, ApiError, fetcher(), getCoinChartUrl(), getCoinSearchUrl(), getExchangeDetailUrl(), getExchangesUrl() (+37 more)

### Community 1 - "Application Shell and Styles"
Cohesion: 0.08
Nodes (38): next, vitest, zustand, inter, jetbrainsMono, metadata, RootLayout(), spaceGrotesk (+30 more)

### Community 2 - "Shared React Components"
Cohesion: 0.11
Nodes (33): clsx, react, metadata, WatchlistPage(), FlashPrice(), Change(), formatCompact(), formatCurrency() (+25 more)

### Community 3 - "Cryptocurrency Brand Assets"
Cohesion: 0.06
Nodes (20): ComparePage(), metadata, combineChartQueries(), CompareClient(), DEFAULT_SELECTED, RANGE_TABS, CompareNormalizedChart(), formatIndex() (+12 more)

### Community 4 - "Discover and Screener"
Cohesion: 0.10
Nodes (32): DiscoverPage(), metadata, DefiPanel(), DiscoverClient(), ExchangesPanel(), INITIAL_SCREENER_FILTERS, PnlText(), ScreenerPanel() (+24 more)

### Community 5 - "Exchange Details"
Cohesion: 0.17
Nodes (24): ExchangeDetailPage(), ChangeCell(), CountryFlag(), DiscoverStatCard(), ExchangeCard(), ExchangeDetailClient(), RANGE_OPTIONS, ExchangeLogo() (+16 more)

### Community 6 - "Market Overview"
Cohesion: 0.12
Nodes (23): MarketPage(), metadata, ChartIcon(), ClockIcon(), CoinChart(), formatPrice(), formatTimestamp(), PriceTooltip() (+15 more)

### Community 7 - "Charts and Coin Statistics"
Cohesion: 0.14
Nodes (18): CoinStats(), formatUsdPrice(), STAT_ITEMS, usdCompactFormatter, Card(), VARIANTS, CalendarIcon(), ChartIcon() (+10 more)

### Community 8 - "Dashboard Data Freshness"
Cohesion: 0.18
Nodes (17): Home(), metadata, DashboardContent(), formatChange(), LineChartWidget, Sparkline, COMPACT_LABELS, DataSourceStatus() (+9 more)

### Community 9 - "React Testing Setup"
Cohesion: 0.13
Nodes (21): devDependencies, jsdom@^29.1.1, tailwindcss@^4, @tailwindcss/postcss@^4, @testing-library/react@^16.3.3, @types/node@^26.6.2, @types/react@^19.3.0, @types/react-dom@^19.3.0 (+13 more)

### Community 10 - "TypeScript Configuration"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 11 - "Enterprise UI Roadmap"
Cohesion: 0.16
Nodes (13): Design System Tokens CSS, Existing Design Tokens and Themes, Phase 0 UI Audit and Definition of Done, Phase 1 Design Tokens, Phase 2 UI Primitives, Phase 3 Application Shell, Phase 4 Dashboard and Pages, Phase 5 Hero Charts and Microcopy (+5 more)

### Community 12 - "Coin Details"
Cohesion: 0.22
Nodes (11): CoinDetailPage(), CoinBreadcrumb(), CoinDetailClient(), DAYS_TO_RANGE, formatCoinLabel(), RANGE_TO_DAYS, CoinHeader(), TrendIcon() (+3 more)

### Community 13 - "Reliability and User Rights"
Cohesion: 0.13
Nodes (11): Concurrent Limited-Resource Purchase, Database Backup and Recovery, Idempotent Submission, Incomplete Signup Recovery, Interrupted File Upload, Operational Logs Tracing and Alerts, Refund and Order Cancellation, Reliability and User Rights Audit (+3 more)

### Community 14 - "Data Table Components"
Cohesion: 0.14
Nodes (14): dependencies, clsx@^2.1.1, next@16.3.5, react@19.2.8, react-dom@19.2.8, react-simple-maps@^5.0.5, recharts@^3.10.1, @tanstack/react-query@^5.103.2 (+6 more)

### Community 15 - "Safe Release Pipeline"
Cohesion: 0.17
Nodes (10): Automated CI Quality Gates, Backward-Compatible Database Migration, Feature Flags, Git Branch Review Workflow, Post-Release Monitoring and Alerts, Preview and Gradual Deployment, Rapid Rollback, Real Tests and Critical Coverage (+2 more)

### Community 16 - "Dashboard UX Audit"
Cohesion: 0.20
Nodes (6): Coin Detail Navigation Link, Compact Mobile Status Indicator, Dashboard Live Trend Review, Expandable Control Accessibility State, Live Data Source Status, Progressive Expansion and Scroll Recovery

### Community 17 - "Deployment Configuration"
Cohesion: 0.22
Nodes (9): CoinGecko Server-Side Proxy, Crypto Dashboard README, Dashboard Page Entry Point, Local Environment Configuration, Next Font and Geist, Next.js Development Server, Next.js Documentation, Vercel Deployment (+1 more)

### Community 18 - "Project Scripts and Tests"
Cohesion: 0.29
Nodes (7): scripts, build, dev, lint, start, test, typecheck

### Community 19 - "Graphify Documentation"
Cohesion: 0.33
Nodes (4): Graph Report, Graphify Knowledge Graph, Graphify Wiki Navigation, Repository Graphify Guidance

### Community 20 - "ESLint Configuration"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@^9, eslint-config-next@16.3.5, eslint, eslint-config-next

### Community 21 - "Agent Workflow Policies"
Cohesion: 0.40
Nodes (3): Critical and High Issue Fix Prompt, One Issue per Commit and Branch, Test After Each Change

### Community 22 - "Next.js Instructions"
Cohesion: 0.40
Nodes (4): Generated Agent Rules Source, Next.js Agent Instructions, Read Installed Next.js Guides, Claude Instructions Reference

## Knowledge Gaps
- **89 isolated node(s):** `Graphify Knowledge Graph`, `Graphify Wiki Navigation`, `Graph Report`, `Idempotent Submission`, `Webhook Reconciliation` (+84 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 231 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **51 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `Application Shell and Styles` to `Shared React Components`, `Discover and Screener`, `Exchange Details`, `Market Overview`, `Dashboard Data Freshness`, `React Testing Setup`, `Coin Details`, `Data Table Components`?**
  _High betweenness centrality (0.057) - this node is a cross-community bridge._
- **What connects `Graphify Knowledge Graph`, `Graphify Wiki Navigation`, `Graph Report` to the rest of the system?**
  _89 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `API and Data Fetching` be split into smaller, more focused modules?**
  _Cohesion score 0.08766803039158387 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Shared React Components` to `Application Shell and Styles`, `Cryptocurrency Brand Assets`, `Discover and Screener`, `Exchange Details`, `Market Overview`, `Dashboard Data Freshness`, `React Testing Setup`, `Coin Details`, `Data Table Components`?**
  _High betweenness centrality (0.056) - this node is a cross-community bridge._
- **Should `Application Shell and Styles` be split into smaller, more focused modules?**
  _Cohesion score 0.07857142857142857 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `Application Shell and Styles` to `API and Data Fetching`, `Shared React Components`, `Cryptocurrency Brand Assets`, `Discover and Screener`, `Exchange Details`, `Dashboard Data Freshness`, `React Testing Setup`, `Vitest Configuration`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **Should `Shared React Components` be split into smaller, more focused modules?**
  _Cohesion score 0.11394557823129252 - nodes in this community are weakly interconnected._
