# FORESIGHT — Implementation Status

> **Document purpose:** the phase-by-phase record of what is implemented, verified, missing, and planned. For product identity, architecture, domain model, and standing decisions, read [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) first.
>
> **Current verified baseline (2026-12-09):** checked against source on branch `docs/team-onboarding` at HEAD `16ef012` (same tree as `main`). Test evidence is from an actual `npm test` run: **294 tests across 18 files, 294 passed, 0 failed**. `npm run lint` is clean, and `npm run build` succeeds with JS output `577.29 kB` (`166.04 kB` gzip) and CSS output `81.63 kB` (`12.74 kB` gzip); Vite still emits a >500 kB chunk-size warning. Workspace persistence uses schema v2 with a lazy v1 → v2 migration. ScenarioRun persistence (entity, repository, store actions, validation) is implemented; the scenario UI remains a placeholder. This document is the canonical source for current verification metrics, test counts, build sizes, and phase status.
>
> **Historical phase record:** the phase-by-phase entries in §B preserve the status and test evidence recorded at the time of each phase. They are historical, not current-state claims. Where a phase entry differs from §A/§C/§D or the baseline above, the current sections and baseline are authoritative. Historical test results at the time each phase was originally committed are **unknown/not recorded** and are not claimed here.
>
> **Status vocabulary:** ✔ Implemented · ◐ Partially implemented · ◻ Placeholder · ✖ Not implemented · **Unverified** = could not be confirmed from the repository.

---

## A. Current Project Status

FORESIGHT is a client-side React SPA (no backend) with:

- A validated domain layer (Business, Product, SalesRecord, Scenario, ScenarioRun) and a versioned simulation-engine contract with one implemented pricing engine.
- Multi-business workspaces with strict business-scoped data isolation, immutable synthetic demo data, and user-created records persisted to `localStorage`.
- Manual CRUD for businesses, products, and sales records; a full CSV/XLSX import pipeline with mapping, preview, and atomic commit.
- ScenarioRun persistence foundation: entity/validation, repository collection, store actions, schema v2 migration, and result-consistency validation; no scenario UI yet.
- A public, bilingual landing page at `/` that explains the product and links into the application; the existing workspace dashboard now lives at `/dashboard`.
- A working constant-elasticity pricing simulator on the dashboard at `/dashboard` (default seed business) and on each business's Products page (business-scoped), with explicit Run submission and stale-input indication; the per-business scenario UI is not implemented yet, although the ScenarioRun data layer exists.
- Phase 5A A1 domain groundwork: duration-weighted sales baselines and business-scoped simulator workbench selection, implemented, unit-tested, and UI-wired on the business Products page.
- English/Arabic localization with full RTL support, including management feedback that resolves against the active language at render time.

**Principal gap:** simulating pricing decisions on *the user's own* business is reachable from that business's Products page. The remaining gap is the user-facing scenario workflow: create, save, list, reopen, rename/delete, and compare. The ScenarioRun persistence foundation (entity, repository, store actions, schema v2) is implemented, but the per-business `scenarios` section is still a placeholder, the dashboard simulator remains demo-based, and simulation results are not exposed as saved scenarios in the UI.

**Note on phase naming:** the user-facing roadmap previously described "Phase 4B — CSV & Excel Import" as upcoming. **The repository shows it is already fully implemented** (commit `a328eff "Phase 4b"`), so it is documented as completed in §B and the next step is Phase 5A (§G).

---

## B. Phase-by-Phase Status

> **Historical phase record.** The entries below preserve the status recorded at each phase; they are not current-state claims. See §A/§C/§D and the verified baseline above for current state.

Commit history through the current HEAD (branch `main`): `4fb4e28 first commit` → `cdcd381 Add Arabic Lang` → `3a02655 Phase 2` → `af1d083 Phase 3` → `81598d6 Phase 4` → `a328eff Phase 4b` → `85223c4 A1` → `bfdb6c1 A1` → `ab84139 explicit runs/stale results` → `1b7e4a6 public landing page` → `27b9382 Vercel SPA rewrite` → `7d10a3f Submit version` → `19a3a38 merge PR #1` → `d8663a8 business pricing/scenario foundation` → `16ef012 merge feat/business-product-simulation`.
The commit that introduced Phase 1 is **not labeled in history** (its artifacts predate or share the initial commits); Phase 1 status below is established by code inspection, not by commit labels.

### Phase 1 — Domain & Simulation Engine Foundation — ✔ Implemented

- **Objective:** framework-free domain entities + validation, a versioned simulation-engine contract, the pricing engine, and adapters for legacy preview data.
- **Implemented functionality:**
  - Entities with full validators: `Business`, `Product` (business/benchmark scope discrimination), `SalesRecord` (period ordering, currency matching), `Scenario` (engine ref, scope rules) — `src/domain/entities/`.
  - Shared validation primitives (`Money`, `LocalizedText`, enums, ISO date/date-time, schema version) — `src/domain/validation.js`; schema constants — `src/domain/constants.js`; `DomainValidationError` — `src/domain/errors.js`.
  - Simulation contract: engine identity, input validation, result validation (metrics, changes, assumptions, warnings), identity-mismatch guard — `src/engines/simulationEngine.js` (`ENGINE_CONTRACT_VERSION = 1`).
  - Pricing engine `pricing.constant-elasticity` v1.0.0 delegating to the single math source `src/features/simulation/domain/simulatePriceChange.js` (`Q1 = Q0 × (P1/P0)^E`, default E = −1.2) — `src/engines/pricingConstantElasticity/engine.js`.
  - Legacy adapters (Northstar store/products → domain entities; benchmark kept outside the repository) — `src/data/adapters/`, `src/data/reference/coffeeBenchmark.js`.
- **Key files:** `src/domain/**`, `src/engines/**`, `src/data/adapters/**`, `src/data/reference/coffeeBenchmark.js`, `src/features/simulation/domain/simulatePriceChange.js`.
- **Tests:** `tests/domainModels.test.js`, `tests/simulatePriceChange.test.js`, `tests/simulationEngineContract.test.js`, `tests/pricingConstantElasticityEngine.test.js`, `tests/legacyAdapters.test.js` — all passing in the 2026-12-06 run.
- **Known limitations:** engine wrapper is not yet called by production UI (§E-3); `Scenario` entity has no storage/UI yet.
- **Status:** ✔ Implemented (commit provenance unlabeled in git history).

### Phase 2 — Routing & Workspace Context — ✔ Implemented

- **Objective:** React Router integration, workspace context, active-business resolution, business switcher, workspace routes/placeholders, not-found handling.
- **Implemented functionality:** provider stack in `src/main.jsx` (`LanguageProvider > BrowserRouter > WorkspaceProvider`); route table with the public landing page `/`, dashboard `/dashboard`, `/businesses`, `/business/:businessId` + `products|sales|imports|scenarios|settings` sections and catch-alls (`src/App.jsx`); URL → active-business resolution with not-found state (`src/features/workspace/resolveWorkspace.js`, `workspaceRoutes.js`); section-preserving business switcher (`businessSwitcher.js`) wired into `TopBar`; per-business overview page (`src/pages/BusinessOverviewPage.jsx`); generic + business-scoped not-found pages.
- **Key files:** `src/features/workspace/**`, `src/App.jsx`, `src/pages/*`, `src/Components/layout/{TopBar,Sidebar}.jsx`.
- **Tests:** `tests/routing.test.js`, `tests/workspace.test.js` (route building/parsing, active section derivation, not-found resolution, switch targets) — passing.
- **Known limitations:** the dashboard at `/dashboard` always resolves to the default seed business; the dashboard/simulator was not generalized to arbitrary businesses (deferred to Phase 5A).
- **Status:** ✔ Implemented.

### Phase 3 — Centralized Data Access & Multi-Business — ✔ Implemented

- **Objective:** repository layer, business-scoped products/sales, multiple demo businesses, integrity validation, dashboard integration.
- **Implemented functionality:** backend-independent `createDataRepository` factory with frozen read-only repositories (`getAll`/`getById`/`getByBusinessId`, `businesses.getSummary`) — `src/data/repositories/`; cross-record integrity checks (references, same-business ownership, currency consistency) — `validateDatasetIntegrity.js`; seed composition of Northstar (adapted legacy values) + two synthetic businesses with genuine Arabic names — `src/data/seed/` (14 sales records total, January 2024, `isSyntheticDemo: true`); dashboard reads through the workspace context with per-business scoped metrics — `src/features/dashboard/`.
- **Key files:** `src/data/repositories/**`, `src/data/seed/**`, `src/features/dashboard/**`.
- **Tests:** `tests/repository.test.js` (seed exposure, scoped queries, summaries, isolation) — passing.
- **Known limitations:** seed-only `dataRepository` singleton and `businessRegistry` still export static snapshots; live data must flow through the workspace store (§E-6).
- **Status:** ✔ Implemented.

### Phase 4A — Manual Business Data Management — ✔ Implemented

- **Objective:** CRUD for businesses/products/sales records, local persistence, integrity and deletion safeguards, corrupt-storage handling.
- **Implemented functionality:**
  - `createWorkspaceStore` (`src/data/store/createWorkspaceStore.js`): create/update/remove for all three entity types with domain validation, duplicate-ID rejection, reference checks, immutability of seed records, no-moving-records-between-businesses rules, currency-change blocking while records exist, cascading deletion guards (business with records / product with sales cannot be deleted).
  - Persistence to `localStorage` key `foresight.workspace-data` with `schemaVersion: 1` at the time of Phase 4A, write-probe availability detection, and corrupt/incompatible states that lock all writes behind an explicit reset — `src/data/persistence/localDataPersistence.js`, `src/data/store/errors.js`, `src/Components/layout/DataStatusBanner.jsx`.
  - Form layer: entity factories (form values ⇄ domain entities, slug-derived unique IDs, timezone resolution) — `src/features/management/entityFactory.js`; stable error-code → translation mapping — `formErrors.js`; shared controls + `InlineConfirm` — `FormControls.jsx`, `InlineConfirm.jsx`.
  - Management pages for Businesses / Products / Sales with AR/EN feedback and read-only demo-business views — `src/pages/{BusinessesPage,ProductsPage,SalesPage}.jsx`.
- **Key files:** `src/data/store/**`, `src/data/persistence/**`, `src/features/management/**`, `src/pages/{Businesses,Products,Sales}Page.jsx`.
- **Tests:** `tests/management.test.js` (entity factories, error mapping), `tests/workspace.test.js` (store behavior) — passing.
- **Known limitations:** swap-then-persist ordering for single mutations (session can briefly diverge from storage on write failure; banner shown — deliberate, documented tradeoff); no export/backup; loaded datasets failing re-validation become wholly corrupt (all-or-nothing load, no per-record quarantine).
- **Status:** ✔ Implemented.

### Phase 4B — CSV & Excel Import — ✔ Implemented *(was listed as upcoming; repository shows complete)*

- **Objective:** file parsing, column mapping, preview, validation, duplicate handling, atomic import, persistence integration.
- **Implemented functionality:**
  - Parsing: CSV via Papa Parse (delimiter guessing, BOM handling) and `.xlsx` via `read-excel-file/browser` (cached values only; formulas never executed; multi-sheet selection); `.xls` explicitly rejected; 5 MB cap — `src/features/imports/parsing/` (`csv.js`, `excel.js`, `table.js` with header-row detection, ragged/duplicate-header/empty-row warnings).
  - Mapping: conservative EN+AR header-alias detection (exact normalized matches only; ambiguous headers reported and left unmapped), manual per-field mapping with column-conflict prevention, required-field/required-group completeness — `src/features/imports/{fields,columnMapping}.js`.
  - Row analysis & preview: per-row validation combining mapping errors, type/date/currency checks, domain-entity validation, product-reference resolution (SKU/ID, cross-business detection), in-file duplicate detection (SKU duplicates; identical sales rows), conflict policy `skip` (default) / `update` (update only touches user-created `manual` products) — `src/features/imports/analyzeImport.js`, rendered with per-row status/issues in `src/pages/ImportsPage.jsx`.
  - Commit: `buildCommitBatch` → single `actions.importRecords()` call; the store validates the whole batch (duplicates vs. repository, business activity, per-record references and currency) and persists **write-before-swap** so a storage failure cannot expose a partial import — `src/data/store/createWorkspaceStore.js` (`importRecords`).
  - UX: result summary + session import history (last 5, session-only).
- **Key files:** `src/features/imports/**`, `src/pages/ImportsPage.jsx`, `src/data/store/createWorkspaceStore.js`.
- **Tests:** `tests/imports.test.js` (640 lines; parsing, mapping, analysis, conflicts, commit batch) — passing.
- **Known limitations:** imported records are stamped `source.kind: 'manual'` (csv/excel provenance declared in the model but not written — §E-4); import history is session-only (not persisted).
- **Status:** ✔ Implemented.

### Public Landing Page — ✔ Implemented *(separate UI task, before Phase 5A A2)*

- **Objective:** give first-time visitors a product landing page at `/` and move the existing workspace dashboard to `/dashboard` without changing dashboard behavior.
- **Implemented functionality:** standalone landing page with hero, implemented-capability feature grid, five-step workflow, assumptions/limitations callout, closing CTA, and footer; all content is translated in English and Arabic; the page reuses the language switcher and sits outside the sidebar/top-bar workspace shell. Primary and footer CTAs link to `/dashboard` (`src/pages/LandingPage.jsx`, `src/App.jsx`).
- **Routing:** `/` → landing page; `/dashboard` → existing dashboard; business routes unchanged. Dashboard and brand navigation now target `/dashboard` (`workspaceRoutes.js`, `Sidebar.jsx`, `Brand.jsx`, `NotFoundPage.jsx`).
- **Key files:** `src/pages/LandingPage.jsx`, `src/App.jsx`, `src/features/workspace/workspaceRoutes.js`, `src/i18n/translations/{en,ar}.js`, `src/index.css`.
- **Tests:** `tests/routing.test.js` covers landing at `/`, dashboard at `/dashboard`, CTA targets, Arabic landing content, and existing business routes; `tests/workspace.test.js` covers the new active-section mapping.
- **Known limitations:** the landing page is informational only; it does not imply that planned engines, saved scenarios, AI, or cloud features exist. A2 remains unimplemented.
- **Status:** ✔ Implemented.

### Phase 5A — Per-business pricing simulation — ◐ Partially implemented (business Products-page UI complete; scenario route and scenario UI not started; ScenarioRun persistence foundation added later)

- **A1 — Sales baseline & simulation workbench selection — ✔ COMPLETE (domain layer, now UI-wired).** Commits `85223c4` (modules + tests) and `bfdb6c1` (validation refinements).
  - **Implemented functionality:**
    - `computeSalesBaseline` — duration-weighted monthly demand (calendar-month handling; 28-day minimum; 89-day “adequate” threshold; 75% coverage; overlap/duplicate invalidation; gross-units basis with returns reported but not deducted; confidence + warning codes) — `src/features/simulation/domain/salesBaseline.js`.
    - `buildSimulationWorkbench` / `resolveSimulationProduct` / `localizeWorkbenchProducts` / default selection helpers — business-scoped workbench, per-product baseline, `supplied` vs `assumed` elasticity, manual-baseline precedence, rejection of cross-business records and benchmark products — `src/features/simulation/domain/simulationSelection.js`.
  - **Tests:** `tests/salesBaseline.test.js` (30 tests) and `tests/simulationSelection.test.js` (21 tests) — all passing in the 2026-12-06 run.
  - **Known limitations:** the dashboard still derives `monthlySales` as the raw summed `unitsSold` (`toDashboardProducts.js`); the per-business `scenarios` route remains a placeholder.
  - **Status:** ✔ A1 complete as a domain layer and wired into the business Products page.
- **Business Products-page simulation — ✔ IMPLEMENTED (not the originally specified A2 route).**
  - `src/features/simulation/components/BusinessPriceSimulator.jsx` maps the active business's products and sales records through `buildSimulationWorkbench` → `resolveSimulationProduct` → `localizeWorkbenchProducts`, then hands only simulator-ready products to the existing `PricingSimulator`. Each product row on `/business/:businessId/products` has a “Simulate price” action.
  - The panel discloses the baseline source, monthly units, confidence, observed coverage, sales-history warnings, the returns-not-deducted rule, and whether elasticity was supplied by the product or assumed. A manual monthly baseline is required when automatic demand is unavailable or zero; the value is session-only component state and is never written to the product or storage.
  - `PricingSimulator` gained optional `sectionId` and `catalogGroupLabel` props and returns `null` when no product is selected; dashboard defaults (`sectionId="scenarios"`, standard catalog label) are unchanged.
  - **Tests:** `tests/businessProductSimulation.test.js` (22 tests), plus routing/feedback tests in `tests/routing.test.js`.
  - **Known limitations:** simulation opens from the Products page rather than the per-business `scenarios` route; baseline confidence/coverage still describe the automatic baseline when a manual value overrides it; there is no persistence of results or scenarios.
- **A2 — `scenarios`-route UI wiring — ✖ NOT STARTED.** The workbench is wired into the business Products page instead; `/business/:businessId/scenarios` remains a placeholder (see §F/§G).
- **Simulator hardening — ✔ complete (predates the business Products-page wiring):** explicit Run execution and six-input frozen-snapshot staleness (`src/features/simulation/domain/simulationRun.js`, `src/features/simulation/components/PricingSimulator.jsx`; tests in `tests/simulationRun.test.js` and `tests/routing.test.js`). This hardens the shared simulator; it does not itself add scenario persistence or start A2.

---

## C. Current Implemented Features

**Fully implemented ✔**
- Public landing page at `/` with localized hero, implemented-feature overview, workflow, assumptions/limitations, CTAs, and footer; the workspace dashboard is served at `/dashboard`.
- Domain entities + validation (Business, Product, SalesRecord, Scenario) and dataset integrity checks.
- Simulation contract + constant-elasticity pricing engine (formula `Q1 = Q0 × (P1/P0)^E`), with reference Coffee benchmark (1,000 → 1,200 YER, E = −1.2).
- Pricing simulator UI: product/benchmark selection, presets, comparison table, CSS comparison chart, explicit assumptions panel; results recalculate only on explicit **Run simulation**, with a stale-input notice — on the dashboard at `/dashboard` and, business-scoped, on each business's Products page.
- Business product price simulation: per-product “Simulate price” action on `/business/:businessId/products`, duration-weighted baseline, confidence/warnings/coverage disclosure, manual session-only baseline when automatic demand is unavailable, and supplied-vs-assumed elasticity disclosure.
- Multi-business workspaces: create/switch/overview; strict per-business scoping; demo businesses readable but immutable.
- Manual CRUD (business / product / sales record) with validation feedback, deletion safeguards, currency lock, AR/EN messages, inline confirmation.
- Language-aware management feedback: success/error notices store translation keys or raw errors and resolve against the active language at render time, so switching language updates a visible notice.
- CSV & XLSX import pipeline (parse → map → validate/preview → atomic commit) with duplicate handling and skip/update policies.
- Local persistence with schema versioning, corruption/incompatibility locking, and confirmed reset.
- Localization EN/AR with RTL/LTR direction, pre-paint direction bootstrap, RTL-aware numerals/icons.
- Phase 5A A1 modules: duration-weighted sales baselines and business-scoped simulator workbench selection (unit-tested and UI-wired on the business Products page).
- Automated test suite and production build pass; exact counts, sizes, and verification date are maintained in the verified baseline above.

**Partially implemented ◐**
- **Per-business simulation (Phase 5A):** pricing simulation is reachable on the business Products page, but the per-business `scenarios` route is still a placeholder, and results are not exposed through a saved-scenario UI or comparable.
- **Dashboard baseline:** the dashboard simulator still uses raw summed units rather than the duration-weighted baseline now used on the business Products page.
- **Scenario lifecycle:** the generic `Scenario` entity + validation exist and are tested but remain unused. `ScenarioRun` persistence (entity, repository collection, store actions, validation, schema v2) is implemented; scenario save/list/detail/compare UI is not.
- **Engine layer integration:** contract + engine exist and are tested; production UI still calls `simulatePriceChange.js` directly, so engine identity/versioning is not yet exercised in-app.
- **Sales-source provenance:** `csv`/`excel`/`pos` source kinds are modeled but imports stamp `manual`.

**Placeholder ◻**
- `/business/:businessId/scenarios` — "Coming soon" page (`WorkspacePlaceholderPage.jsx`).
- `/business/:businessId/settings` — "Coming soon" page.

**Not implemented ✖**
- Scenario access from the per-business `scenarios` route; that route remains a placeholder. The dashboard workspace is still fixed to the default seed business, while user-business simulation is available from each business's Products page.
- Saved-scenario UI, scenario listing/detail/compare, and scenario rename/delete UI. The ScenarioRun entity, repository collection, store actions, validation, and schema v2 persistence foundation exist, but no user-facing scenario workflow does.
- Inventory / Marketing / Staffing / Expansion / Financial decision engines.
- AI assistance; backend, authentication, cloud persistence, monitoring.
- Data export/backup; multi-tab synchronization; component/E2E tests; CI.

---

## D. Current Data and Persistence State

*(Current data-state notes verified 2026-12-09; seed counts below reflect the fixtures in `src/data/seed/`. This section describes the current implementation, not the historical phase record.)*

- **Demo businesses (3, all `isSyntheticDemo: true`, immutable):**
  - `northstar-supply` — Northstar Supply, USD, Portland (adapted from the original legacy preview; 8 products, 8 monthly sales records — values preserved byte-for-byte from the legacy preview data).
  - `cedar-clay-studio` — Cedar & Clay Studio, EUR, Porto (3 products / 3 sales records, EN+AR names).
  - `harbor-light-goods` — Harbor Light Goods, CAD, Halifax (3 products / 3 sales records, EN+AR names).
  - Sales periods are uniformly January 2024 monthly. A standalone Coffee benchmark scenario (YER) exists outside the repository for the simulator.
- **User-created data:** persisted only in `localStorage` (`foresight.workspace-data`, currently `schemaVersion: 2` with a `scenarios` collection); must be `manual`-sourced and never attached to a demo business; re-validated on load; seed data is re-injected at runtime and never persisted.
- **Repository operations available:** `getAll`, `getById`, `getByBusinessId` (products/sales/scenarios), `businesses.getSummary` (counts, total units, period range). No query/pagination layer; datasets are expected to remain small (single-browser local data).
- **Mutation operations available:** `create/update/removeBusiness`, `create/update/removeProduct`, `create/update/removeSalesRecord`, `createScenario`, `updateScenarioMetadata`, `removeScenario`, `importRecords` (atomic batch), `resetLocalData`.
- **Sales baseline (A1):** `computeSalesBaseline` returns duration-weighted monthly demand with `confidence` `none`/`low`/`adequate`. The business Products-page simulator uses it through `BusinessPriceSimulator`; the dashboard still sums `unitsSold` per product. A manual monthly baseline entered in the business simulator is session-only and never persisted.
- **Simulation results:** the simulator keeps its last result in component state only. ScenarioRun store actions can persist immutable result snapshots, but no UI currently calls them.
- **Data limitations:** no export/import of the workspace itself (only CSV/XLSX entity import); corrupt store ⇒ locked until explicit reset (data loss); a lazy v1 → v2 migration is implemented, but no v2 → v3 migration exists yet; multi-tab edits last-write-win; in-memory session may briefly diverge from storage after a failed write (banner shown).

---

## E. Known Issues and Technical Debt

Confirmed by inspection (no speculative entries):

1. **Simulator reachability (partially resolved).** Pricing simulation is available on `/dashboard` (always the default seed business) and on each business's Products page (business-scoped, including user-created businesses). It is not yet available from the per-business `scenarios` route, which remains a placeholder; scenarios cannot be saved, listed, or compared through the UI, although the ScenarioRun data layer exists.
2. **Engine layer bypass.** Production UI calls `src/features/simulation/domain/simulatePriceChange.js` directly; `runSimulationEngine` is not on the production execution path. The engine contract is exercised by tests and by ScenarioRun result/identity validation, but engine identity/versioning is not recorded by live simulations. Also a layering inversion: `src/engines/` imports from `src/features/`, `src/domain/entities/scenarioRun.js` imports the engine, and the calculation module imports from `src/data/reference/`. The target pricing-module boundary and production engine-execution policy remain undecided.
3. **Seed-only singletons exported.** `src/data/repositories/dataRepository.js` and `src/features/workspace/businessRegistry.js` expose static seed-only snapshots (used as default parameters/tests). Importing them in future UI code would silently hide user data — new code must use the workspace store.
4. **Import provenance loss.** `importRecords` stamps `source: { kind: 'manual' }` on everything (`src/data/store/createWorkspaceStore.js`), despite `csv`/`excel` kinds being modeled.
5. **Recovery is destructive.** Corrupt/incompatible storage locks all writes; the only recovery is `resetLocalData()` (deletes all user data). No export/backup exists.
6. **Dead template code.** `src/main.tsx`, `src/App.tsx`, `src/App.css` (empty) are unused; `main.tsx` contains the only Bootstrap CSS import. Real entry: `index.html` → `src/main.jsx`.
7. **Dependency bloat.** Many unused declared packages (MUI, Radix, Supabase, Hono, TanStack Query, i18next, Tailwind — not configured in `vite.config.ts` — recharts, etc.). Actively used: react/react-dom, react-router-dom, lucide-react, papaparse, read-excel-file.
8. **Locale-hardcoded formatting.** All `Intl.NumberFormat` usage is `en-US` (`src/utils/formatCurrency.js`, `formatSimulationMetrics.js`) even in Arabic RTL; some currency heuristics (YER rounding) live in `PricingSimulator.jsx`.
9. **No multi-tab sync; no CI; no interactive component/E2E tests.** Coverage is mostly domain/logic via `node:test`; route rendering is checked through Vite SSR in `tests/routing.test.js`.
10. **Import history is session-only** (component state in `ImportsPage.jsx`, last 5 entries, lost on reload).
11. **Dashboard still ignores the baseline.** `toDashboardProducts.js` sets `monthlySales` to the raw summed `unitsSold`, while the business Products-page simulator uses A1's duration-weighted baseline. The dashboard therefore does not surface coverage, confidence, overlaps, or manual baselines.
12. **Not-found workspaces still expose global metadata.** `resolveWorkspace` returns `businesses` and `defaultBusiness` even when `isNotFound` is true; scoped products/sales are empty and `summary` is `null`, and `App.jsx` renders `BusinessNotFoundPage`, so the fallback is not displayed. Consumers of `useWorkspace()` can still read it — keep route-level guards.
13. **Production bundle warning.** `npm run build` succeeds, but Vite warns that a chunk exceeds 500 kB; current sizes are maintained in the verified baseline above. No code-splitting has been applied.
14. **Manual baseline display (non-blocking).** When a manual baseline overrides the automatic one, `BaselineSummary` still shows the automatic baseline's confidence, coverage, and warnings; the source and monthly units correctly reflect the manual value.
15. **Imports feedback is not language-aware (pre-existing).** `ImportsPage.jsx` stores `describeStoreError(error, t)` in `result.message`, so an import error can remain in the previous language after switching. The Products/Businesses/Sales feedback paths are language-aware.

---

## F. Upcoming Development Roadmap

> Roadmap items are **plans, not completed functionality** — except Phase 4B, the Phase 5A A1 domain layer, the business Products-page simulation UI, and the ScenarioRun persistence foundation, which the repository shows are already implemented (§B/§D).

### Phase 4B — CSV & Excel Import — ✔ already implemented (see §B, Phase 4B)

### Phase 5A — Per-business pricing simulation — ◐ PARTIAL
Objective: make simulation a real, per-business workspace feature on top of the existing ScenarioRun foundation and the A1 domain layer.

**A1 — Sales baseline & workbench selection — ✔ complete (UI-wired on the business Products page; see §B).**

**Business Products-page UI — ✔ implemented (see §B).**
- The active business's products/sales are mapped through the workbench adapter and exposed from each product row on `/business/:businessId/products`.
- Baseline confidence/warnings are surfaced, and a manual session-only baseline is required when the automatic estimate is unavailable or invalid.
- `simulatePriceChange.js` behavior and existing tests are preserved.

**A2 — `scenarios`-route wiring — ✖ not started.**
- Build the same workbench in `/business/:businessId/scenarios` (replace the placeholder) if the scenario route is to host simulation directly.
- Scenario creation/listing/activation UI remains to be designed.

**Later Phase 5A steps — ✖ not started.**
- Route execution through `runSimulationEngine` so engine identity/version is recorded. The production engine-execution policy remains undecided.
- Scenario creation/configuration UI and scenario listing/detail/compare. The ScenarioRun snapshot model, repository, store actions, and schema v2 persistence foundation already exist; no schema bump is needed for UI using those existing fields. Any new persisted fields would require a new schema version and migration.
- Scenario rename/delete UI on top of the existing metadata actions.

### Phase 5B — *(planned — not started; scope not yet defined in the repository)*
No Phase 5B work has started; it is outside the scope of this documentation update.

### Phase 6 — Additional Decision Engines *(planned — not started)*
Inventory, Marketing, Staffing, Expansion, Financial decisions — each as an independent engine implementing the existing contract, with its own inputs/assumptions/limitations surfaced in the UI. None has any code today.

### Phase 7 — AI Assistance *(planned — not started)*
Explain simulation results, help configure scenarios, summarize assumptions and risks. **Standing constraint:** AI must never invent numerical simulation results and must never silently introduce unsupported assumptions — numbers come only from executed engines; AI output must be clearly separated from calculated output.

### Phase 8 — Production Readiness *(planned — not started)*
Backend architecture (the repository contract is designed to be backend-swappable), authentication, cloud persistence with real migrations, security review, deployment, monitoring, reliability/backup story. No code exists.

### Planned Team Workstreams — ✖ not started

These are approved planning topics, not implemented architecture. They must not be described as current behavior.

**A — Pricing domain extraction.**
- Extract pure pricing calculation, model constants, and result-consistency validation into a neutral lower-layer module.
- Preserve the existing formula, input/output contract, metric names, and ScenarioRun validation behavior.
- The target module path and whether production execution should move to `runSimulationEngine` remain undecided.

**B — New Product Pricing Advisor.**
- Build a separate, pure advisor domain and product-facing UI; do not present advisor output as a demand forecast.
- Use explicit cost, markup, margin, overhead allocation, competitor context, and positioning inputs.
- Proposed first-iteration scope: session-only advisor inputs with no product-schema or persistence change. This recommendation is pending implementation approval.

---

## G. Immediate Next Step

**Phase 5A — remaining: build the per-business scenario UI on the existing ScenarioRun foundation.**

Rationale: Phases 1–4A **and 4B** are verified implemented, Phase 5A A1 is complete and now wired into the business Products page (§B), and language-aware management feedback is complete. The remaining gap is the user-facing scenario workflow: `/business/:businessId/scenarios` is still a placeholder, and saved scenarios are not created, listed, opened, renamed/deleted, or compared in the UI. The next authorized increment should decide whether the `scenarios` route reuses `BusinessPriceSimulator` directly or lists saved scenarios that open it; keep `simulatePriceChange.js` behavior and all existing tests unchanged. The ScenarioRun persistence foundation already exists in schema v2, so no schema-version bump is required for a UI that uses the existing fields; any new persisted fields require an explicit migration. The target pricing-module boundary and production engine-execution policy remain undecided. Do not start Phase 5B without explicit authorization.

---

## H. How to Continue Development

Handoff checklist for a new session (human or AI):

1. Read `PROJECT_CONTEXT.md` (identity, architecture, domain, standing decisions).
2. Read this file (`IMPLEMENTATION_STATUS.md`) — current phase state and constraints.
3. Inspect the relevant source files for the task at hand; verify claims against code, not memory.
4. Check `git status` — note any uncommitted work before changing anything; never discard or reset existing changes.
5. Confirm the current phase and its constraints (see §F/§G; Project Context §J lists decisions that must be preserved).
6. Propose a scoped implementation plan **before** modifying code; get approval for anything architectural.
7. Preserve existing functionality, the pricing formula (`src/features/simulation/domain/simulatePriceChange.js`), and the test suite — run `npm test`, `npm run lint`, and `npm run build` after changes (add tests for new logic; node:test, no React in tests).
8. Update this document after completing a phase: move items from roadmap to a completed-phase entry with objective, files, and **actual** test evidence; refresh the verification date. Update `PROJECT_CONTEXT.md` only when architecture/models/technology/vision materially change.
