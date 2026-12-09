# FORESIGHT — Feature Status

Status vocabulary:

- **Implemented** — available in the application and covered by tests where applicable.
- **Partial** — a working subset exists, with important missing behavior.
- **Placeholder** — route or UI exists but the feature is not available.
- **Planned** — not implemented.

> “ScenarioRun persistence foundation” is implemented in the data layer, but the
> user-facing scenario workflow is not. Do not describe scenario saving as
> available.

| Feature | Current implementation | Relevant source | Status | Known limitations |
|---|---|---|---|---|
| Public landing page | Bilingual product overview, capability grid, workflow, limitations, CTAs | `src/pages/LandingPage.jsx`, `src/i18n/translations/` | **Implemented** | Informational only |
| Demo dashboard | Seed dashboard with metrics, catalog, product modal, simulator | `src/pages/DashboardPage.jsx`, `src/features/dashboard/` | **Implemented** | Uses demo data and raw summed units, not the business baseline |
| Multi-business workspaces | Create, switch, overview, scoped data | `src/features/workspace/`, `src/pages/BusinessesPage.jsx`, `BusinessOverviewPage.jsx` | **Implemented** | Single browser/local data only |
| Business CRUD | Create, edit, delete user businesses | `src/pages/BusinessesPage.jsx`, `buildBusinessEntity`, store actions | **Implemented** | Demo businesses read-only; deletion blocked while records exist |
| Product CRUD | Create, edit, delete products | `src/pages/ProductsPage.jsx`, `buildProductEntity`, store actions | **Implemented** | Demo products read-only; deletion blocked while sales exist |
| Sales CRUD | Create, edit, delete sales records | `src/pages/SalesPage.jsx`, `buildSalesRecordEntity`, store actions | **Implemented** | Currency must match business |
| CSV/XLSX import | Parse, map columns, validate, preview, duplicate handling, atomic commit | `src/pages/ImportsPage.jsx`, `src/features/imports/` | **Implemented** | `.xls` unsupported; imports stamped `manual`; history session-only |
| Business products simulation | Per-product **Simulate price**, workbench baseline, manual fallback, explicit run | `src/features/simulation/components/BusinessPriceSimulator.jsx`, `ProductsPage.jsx` | **Implemented** | No scenario saving from the simulator |
| Dashboard simulator | Pricing simulator on the demo dashboard | `src/features/simulation/components/PricingSimulator.jsx`, `DashboardPage.jsx` | **Implemented** | Demo-only; raw unit basis |
| Duration-weighted baseline | Monthly demand from observed duration, confidence, warnings | `src/features/simulation/domain/salesBaseline.js` | **Implemented** | Returns not deducted; sparse data gives low/none confidence |
| Manual monthly baseline | Session-only manual Q0 when automatic baseline is unavailable | `BusinessPriceSimulator.jsx`, `resolveSimulationProduct` | **Implemented** | Not persisted to product; must be re-entered |
| Explicit run / stale result | Last successful result and frozen six-input snapshot; stale detection | `src/features/simulation/domain/simulationRun.js`, `PricingSimulator.jsx` | **Implemented** | Results are session-only; no saved scenarios |
| Pricing engine / result consistency | Constant-elasticity formula, engine adapter, consistency validation | `simulatePriceChange.js`, `src/engines/pricingConstantElasticity/engine.js` | **Implemented** | UI executes `simulatePriceChange` directly; engine execution wrapper is not on the production path |
| ScenarioRun persistence foundation | ScenarioRun entity, repository collection, store actions, workspace schema migration | `src/domain/entities/scenarioRun.js`, `src/data/persistence/`, `src/data/store/`, `src/data/repositories/` | **Implemented** | Data layer only; no save/list/detail/compare UI; no seed scenarios |
| Scenario save/list/detail/compare | No UI; ScenarioRun data layer exists | `/business/:businessId/scenarios` placeholder | **Placeholder** | The route shows “Saved scenarios are coming later”; no save/list/detail/compare workflow |
| Scenario rename/delete UI | Store actions exist; no UI | `updateScenarioMetadata`, `removeScenario` | **Planned** | No user-facing metadata or deletion workflow |
| Settings | None | `/business/:businessId/settings` placeholder | **Placeholder** | No settings model or UI |
| New Product Pricing Advisor | None; planned workstream B | No source | **Planned** | Must not invent demand without sales history; proposed session-only inputs pending implementation approval |
| User-business analytics/trends | Business overview summary only | `BusinessOverviewPage.jsx`, repository summaries | **Partial** | No trend, segmentation, or baseline-aligned user analytics |
| Contribution profit / overhead | None | No source | **Planned** | Current profit is price − unit cost only |
| Competitor pricing inputs | None | No source | **Planned** | No competitor data model |
| Seasonality | None | No source | **Planned** | No time-series seasonal model |
| Customer loyalty / retention | None | No source | **Planned** | No behavioral data model |
| Inventory constraints | None | No source | **Planned** | No inventory model |
| Additional decision engines | None | No source | **Planned** | Only pricing exists |
| English/Arabic + RTL | Dictionaries, direction, pre-paint language | `src/i18n/`, `index.html` | **Implemented** | Number formatting is `en-US` even in Arabic |
| Versioned local persistence | Versioned workspace schema with lazy migration and corrupt/incompatible locking; current version in `IMPLEMENTATION_STATUS.md` | `src/data/persistence/` | **Implemented** | Forward-only practical rollback; no export/backup; reset is destructive |
| Automated tests | Node test suite; current count and verification date in `IMPLEMENTATION_STATUS.md` | `tests/` | **Implemented** | No CI configured; no interactive component/E2E tests |
| Vercel SPA rewrite | `vercel.json` catch-all rewrite | `vercel.json` | **Implemented** | Deep-link and asset behavior must be verified on preview |
| Export/backup | None | No source | **Planned** | Data is local to one browser origin |
| Backend/auth/cloud/multi-user | None | No source | **Planned** | No account, server, sync, or collaboration |

## Planned engineering workstreams

These are planning topics, not implemented product features. Current phase status is maintained in [`IMPLEMENTATION_STATUS.md`](../IMPLEMENTATION_STATUS.md).

| Workstream | Scope | Status | Constraints |
|---|---|---|---|
| A — Pricing domain extraction | Extract pure pricing calculation, model constants, and result-consistency validation into a neutral lower-layer module while preserving the existing formula and output contract | **Planned** | Target module path and production engine-execution policy are undecided |
| B — New Product Pricing Advisor | Separate pure advisor domain and product-facing UI using explicit cost, markup, margin, overhead, competitor, and positioning inputs | **Planned** | Proposed session-only inputs pending approval; no demand forecasts without sales history; no schema change in the first iteration |
