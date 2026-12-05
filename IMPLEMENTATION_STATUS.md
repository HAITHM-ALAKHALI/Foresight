# FORESIGHT — Implementation Status

> **Document purpose:** the phase-by-phase record of what is implemented, verified, missing, and planned. For product identity, architecture, domain model, and standing decisions, read [`PROJECT_CONTEXT.md`](./PROJECT_CONTEXT.md) first.
>
> **Verification basis:** every claim below was checked against source on **2026-12-04**. Test evidence is from an actual `npm test` run on that date: **126 tests, 126 passed, 0 failed** (`npm run lint` also clean). Historical test results at the time each phase was originally committed are **unknown/not recorded** and are not claimed here.
>
> **Status vocabulary:** ✔ Implemented · ◐ Partially implemented · ◻ Placeholder · ✖ Not implemented · **Unverified** = could not be confirmed from the repository.

---

## A. Current Project Status

FORESIGHT is a client-side React SPA (no backend) with:

- A validated domain layer (Business, Product, SalesRecord, Scenario) and a versioned simulation-engine contract with one implemented pricing engine.
- Multi-business workspaces with strict business-scoped data isolation, immutable synthetic demo data, and user-created records persisted to `localStorage`.
- Manual CRUD for businesses, products, and sales records; a full CSV/XLSX import pipeline with mapping, preview, and atomic commit.
- A working constant-elasticity pricing simulator **on the root dashboard only** (default seed business); per-business scenario management is not implemented yet.
- English/Arabic localization with full RTL support.

**Principal gap:** the core product promise — simulating decisions on *the user's own* business — is not yet reachable, because the simulator lives only on the demo dashboard and the per-business `scenarios` section is a placeholder. Phase 5 addresses this.

**Note on phase naming:** the user-facing roadmap previously described "Phase 4B — CSV & Excel Import" as upcoming. **The repository shows it is already fully implemented** (commit `a328eff "Phase 4b"`), so it is documented as completed in §B and the next step is Phase 5 (§G).

---

## B. Completed Phases

Commit history (branch `main`): `4fb4e28 first commit` → `cdcd381 Add Arabic Lang` → `3a02655 Phase 2` → `af1d083 Phase 3` → `81598d6 Phase 4` → `a328eff Phase 4b`.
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
- **Tests:** `tests/domainModels.test.js`, `tests/simulatePriceChange.test.js`, `tests/simulationEngineContract.test.js`, `tests/pricingConstantElasticityEngine.test.js`, `tests/legacyAdapters.test.js` — all passing in the 2026-12-04 run.
- **Known limitations:** engine wrapper is not yet called by production UI (§E-3); `Scenario` entity has no storage/UI yet.
- **Status:** ✔ Implemented (commit provenance unlabeled in git history).

### Phase 2 — Routing & Workspace Context — ✔ Implemented

- **Objective:** React Router integration, workspace context, active-business resolution, business switcher, workspace routes/placeholders, not-found handling.
- **Implemented functionality:** provider stack in `src/main.jsx` (`LanguageProvider > BrowserRouter > WorkspaceProvider`); route table with `/`, `/businesses`, `/business/:businessId` + `products|sales|imports|scenarios|settings` sections and catch-alls (`src/App.jsx`); URL → active-business resolution with not-found state (`src/features/workspace/resolveWorkspace.js`, `workspaceRoutes.js`); section-preserving business switcher (`businessSwitcher.js`) wired into `TopBar`; per-business overview page (`src/pages/BusinessOverviewPage.jsx`); generic + business-scoped not-found pages.
- **Key files:** `src/features/workspace/**`, `src/App.jsx`, `src/pages/*`, `src/Components/layout/{TopBar,Sidebar}.jsx`.
- **Tests:** `tests/routing.test.js`, `tests/workspace.test.js` (route building/parsing, active section derivation, not-found resolution, switch targets) — passing.
- **Known limitations:** root `/` always resolves to the default seed business; the dashboard/simulator was not generalized to arbitrary businesses (deferred to Phase 5).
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
  - Persistence to `localStorage` key `foresight.workspace-data` with `schemaVersion: 1`, write-probe availability detection, and corrupt/incompatible states that lock all writes behind an explicit reset — `src/data/persistence/localDataPersistence.js`, `src/data/store/errors.js`, `src/Components/layout/DataStatusBanner.jsx`.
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

---

## C. Current Implemented Features

**Fully implemented ✔**
- Domain entities + validation (Business, Product, SalesRecord, Scenario) and dataset integrity checks.
- Simulation contract + constant-elasticity pricing engine (formula `Q1 = Q0 × (P1/P0)^E`), with reference Coffee benchmark (1,000 → 1,200 YER, E = −1.2).
- Live pricing simulator UI: product/benchmark selection, presets, live comparison table, CSS comparison chart, explicit assumptions panel — on the root dashboard.
- Multi-business workspaces: create/switch/overview; strict per-business scoping; demo businesses readable but immutable.
- Manual CRUD (business / product / sales record) with validation feedback, deletion safeguards, currency lock, AR/EN messages, inline confirmation.
- CSV & XLSX import pipeline (parse → map → validate/preview → atomic commit) with duplicate handling and skip/update policies.
- Local persistence with schema versioning, corruption/incompatibility locking, and confirmed reset.
- Localization EN/AR with RTL/LTR direction, pre-paint direction bootstrap, RTL-aware numerals/icons.
- Automated test suite: 13 files, 126 tests, all passing (2026-12-04); ESLint clean.

**Partially implemented ◐**
- **Scenario lifecycle:** the `Scenario` entity + validation exist and are tested, but nothing creates, stores, lists, or runs scenarios (no repository collection, no persistence, no UI).
- **Engine layer integration:** contract + engine exist and are tested; production UI still calls `simulatePriceChange.js` directly, so engine identity/versioning is not yet exercised in-app.
- **Sales-source provenance:** `csv`/`excel`/`pos` source kinds are modeled but imports stamp `manual`.

**Placeholder ◻**
- `/business/:businessId/scenarios` — "Coming soon" page (`WorkspacePlaceholderPage.jsx`).
- `/business/:businessId/settings` — "Coming soon" page.

**Not implemented ✖**
- Simulator/scenario access for user-created businesses (dashboard `/` is fixed to the default seed business).
- Saved scenarios, immutable result snapshots (`ScenarioRun` does not exist), multi-scenario comparison.
- Inventory / Marketing / Staffing / Expansion / Financial decision engines.
- AI assistance; backend, authentication, cloud persistence, monitoring.
- Data export/backup; multi-tab synchronization; component/E2E tests; CI.

---

## D. Current Data and Persistence State

*(Verified 2026-12-04 — counts and fixtures below reflect the seed definitions in `src/data/seed/`.)*

- **Demo businesses (3, all `isSyntheticDemo: true`, immutable):**
  - `northstar-supply` — Northstar Supply, USD, Portland (adapted from the original legacy preview; 8 products, 8 monthly sales records — values preserved byte-for-byte from the legacy preview data).
  - `cedar-clay-studio` — Cedar & Clay Studio, EUR, Porto (3 products / 3 sales records, EN+AR names).
  - `harbor-light-goods` — Harbor Light Goods, CAD, Halifax (3 products / 3 sales records, EN+AR names).
  - Sales periods are uniformly January 2024 monthly. A standalone Coffee benchmark scenario (YER) exists outside the repository for the simulator.
- **User-created data:** persisted only in `localStorage` (`foresight.workspace-data`, `schemaVersion: 1`); must be `manual`-sourced and never attached to a demo business; re-validated on load; seed data is re-injected at runtime and never persisted.
- **Repository operations available:** `getAll`, `getById`, `getByBusinessId` (products/sales), `businesses.getSummary` (counts, total units, period range). No query/pagination layer; datasets are expected to remain small (single-browser local data).
- **Mutation operations available:** `create/update/removeBusiness`, `create/update/removeProduct`, `create/update/removeSalesRecord`, `importRecords` (atomic batch), `resetLocalData`.
- **Data limitations:** no export/import of the workspace itself (only CSV/XLSX entity import); corrupt store ⇒ locked until explicit reset (data loss); no migrations beyond strict schema-version equality (v1 only); multi-tab edits last-write-win; in-memory session may briefly diverge from storage after a failed write (banner shown).

---

## E. Known Issues and Technical Debt

Confirmed by inspection (no speculative entries):

1. **Simulator reachability (product-critical).** The pricing simulator exists only on `/`, which always resolves to the default seed business; user-created businesses cannot simulate (see §C).
2. **Engine layer bypass.** Production UI calls `src/features/simulation/domain/simulatePriceChange.js` directly; `runSimulationEngine` and the contract are exercised only by tests, so engine identity/versioning is not yet used in-app. Also a layering inversion: `src/engines/` imports from `src/features/` and the calculation module imports from `src/data/reference/`.
3. **Seed-only singletons exported.** `src/data/repositories/dataRepository.js` and `src/features/workspace/businessRegistry.js` expose static seed-only snapshots (used as default parameters/tests). Importing them in future UI code would silently hide user data — new code must use the workspace store.
4. **Import provenance loss.** `importRecords` stamps `source: { kind: 'manual' }` on everything (`src/data/store/createWorkspaceStore.js`), despite `csv`/`excel` kinds being modeled.
5. **Recovery is destructive.** Corrupt/incompatible storage locks all writes; the only recovery is `resetLocalData()` (deletes all user data). No export/backup exists.
6. **Dead template code.** `src/main.tsx`, `src/App.tsx`, `src/App.css` (empty) are unused; `main.tsx` contains the only Bootstrap CSS import. Real entry: `index.html` → `src/main.jsx`.
7. **Dependency bloat.** Many unused declared packages (MUI, Radix, Supabase, Hono, TanStack Query, i18next, Tailwind — not configured in `vite.config.ts` — recharts, etc.). Actively used: react/react-dom, react-router-dom, lucide-react, papaparse, read-excel-file.
8. **Locale-hardcoded formatting.** All `Intl.NumberFormat` usage is `en-US` (`src/utils/formatCurrency.js`, `formatSimulationMetrics.js`) even in Arabic RTL; some currency heuristics (YER rounding) live in `PricingSimulator.jsx`.
9. **No multi-tab sync; no CI; no component/E2E tests** (logic-only coverage via `node:test`).
10. **Import history is session-only** (component state in `ImportsPage.jsx`, last 5 entries, lost on reload).

---

## F. Upcoming Development Roadmap

> Roadmap items are **plans, not completed functionality** — except Phase 4B, which the repository shows is already implemented (§B).

### Phase 4B — CSV & Excel Import — ✔ already implemented (see §B, Phase 4B)

### Phase 5 — Scenario Management *(planned — not started)*
Objective: make simulation a real, per-business workspace feature on top of the existing `Scenario` entity.
- Scenario creation & configuration per business (product-scoped initially, consistent with the engine's `supportedScopeTypes`).
- Simulation runs executed through the engine contract (`runSimulationEngine`) so engine identity/version is recorded — wiring the currently test-only engine layer into production.
- Saved **immutable result snapshots** (concept: `ScenarioRun`) capturing inputs, outputs, assumptions, and engine identity at run time.
- Scenario listing, status (`draft`/`saved`/`archived`), and comparison of alternatives.
- Make the simulator reachable for **user-created businesses** (replacing the `scenarios` placeholder; pricing math in `simulatePriceChange.js` must remain untouched).
- Requires a persistence schema bump (`WORKSPACE_DATA_SCHEMA_VERSION`) with an explicit migration strategy (Project Context §J-9).

### Phase 6 — Additional Decision Engines *(planned — not started)*
Inventory, Marketing, Staffing, Expansion, Financial decisions — each as an independent engine implementing the existing contract, with its own inputs/assumptions/limitations surfaced in the UI. None has any code today.

### Phase 7 — AI Assistance *(planned — not started)*
Explain simulation results, help configure scenarios, summarize assumptions and risks. **Standing constraint:** AI must never invent numerical simulation results and must never silently introduce unsupported assumptions — numbers come only from executed engines; AI output must be clearly separated from calculated output.

### Phase 8 — Production Readiness *(planned — not started)*
Backend architecture (the repository contract is designed to be backend-swappable), authentication, cloud persistence with real migrations, security review, deployment, monitoring, reliability/backup story. No code exists.

---

## G. Immediate Next Step

**Phase 5 — Scenario Management.**

Rationale: Phases 1–4A **and 4B** are verified implemented (§B). The architecture already anticipates Phase 5 — the `Scenario` entity, the engine contract, the preserved `scenarios` section in the business switcher, and the placeholder route all exist — while the biggest product gap (users cannot simulate on their own businesses) remains open. Scope the first increment as: wire the pricing simulator into `/business/:businessId/scenarios` using the workspace context's business-scoped data, route execution through the engine contract, and add scenario persistence (schema version bump + migration) with at least draft/saved scenarios. Preserve `simulatePriceChange.js` behavior and all existing tests.

---

## H. How to Continue Development

Handoff checklist for a new session (human or AI):

1. Read `PROJECT_CONTEXT.md` (identity, architecture, domain, standing decisions).
2. Read this file (`IMPLEMENTATION_STATUS.md`) — current phase state and constraints.
3. Inspect the relevant source files for the task at hand; verify claims against code, not memory.
4. Check `git status` — note any uncommitted work before changing anything; never discard or reset existing changes.
5. Confirm the current phase and its constraints (see §F/§G; Project Context §J lists decisions that must be preserved).
6. Propose a scoped implementation plan **before** modifying code; get approval for anything architectural.
7. Preserve existing functionality, the pricing formula (`src/features/simulation/domain/simulatePriceChange.js`), and the test suite — run `npm test` and `npm run lint` after changes (add tests for new logic; node:test, no React in tests).
8. Update this document after completing a phase: move items from roadmap to a completed-phase entry with objective, files, and **actual** test evidence; refresh the verification date. Update `PROJECT_CONTEXT.md` only when architecture/models/technology/vision materially change.
