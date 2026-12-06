# FORESIGHT — Project Context

> **Document purpose:** the long-term reference for FORESIGHT's product identity, architecture, domain model, and standing engineering decisions. Update it when architecture, core models, technology choices, or product vision materially change. Do not use it as a chronological development log — phase-by-phase progress lives in [`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md).
>
> **Last verified against source:** 2026-12-06 (A1 domain layer at commits `85223c4` and `bfdb6c1`, the explicit-run/staleness simulator hardening, the public landing page, the business Products-page pricing simulation, and language-aware management feedback; 233/233 automated tests passing across 17 files, ESLint clean, production build succeeding with a chunk-size warning).

---

## A. Project Overview

- **Project name:** FORESIGHT
- **Product identity:** Business Decision Support Platform
- **Tagline:** *"See the impact before you decide."*

FORESIGHT helps independent small-business owners evaluate hypothetical business decisions against their own catalog and sales data **before** applying them in the real world. It answers questions of the form: *"If I change X, what is the estimated impact on demand, revenue, and profit — and under which assumptions?"*

**Problem being solved.** Small-business owners routinely make high-stakes decisions (pricing changes being the first supported case) with no systematic way to estimate consequences in advance. Guesswork leads to lost revenue, unsold stock, or margin erosion. FORESIGHT provides a low-risk, structured environment to rehearse those decisions first.

**Target users.** Independent retailers and small-business owners, including Arabic-speaking markets. The product is bilingual (English/Arabic), multi-currency, and works entirely offline in the browser — no account, no server, no data upload.

**Main product value.**

1. A clean, business-scoped view of the user's products and sales data.
2. One or more **decision support tools** (pricing simulation is the first available; more planned) that convert a hypothetical decision into estimated, side-by-side outcomes.
3. Honest visibility into the assumptions and limitations behind every estimate.

FORESIGHT is **not** a pricing calculator. Pricing is simply the first implemented decision module on a platform intended to cover many decision types (see §C).

---

## B. Product Vision

Business owners should be able to evaluate hypothetical decisions before implementing them. The intended end-to-end journey:

1. **Create or select a business** — the workspace is always scoped to exactly one business.
2. **Provide business information and data** — products and sales records, entered manually or imported from CSV/Excel.
3. **Select a supported decision category** — e.g. pricing (implemented); inventory, marketing, staffing, expansion, and financial decisions are planned, not implemented.
4. **Configure a hypothetical scenario** — e.g. "raise the price of product P from 1,000 to 1,200."
5. **Run a simulation** using a versioned, deterministic engine.
6. **Review estimated outcomes** together with the assumptions, risks, and limitations that produced them.
7. **Compare alternatives** — current vs. proposed today; multiple saved scenarios are planned.
8. **Make an informed real-world decision.**

**Framing rule (must be preserved in product copy and UI):** simulation outputs are **conditional estimates derived from stated assumptions** — most importantly an assumed price elasticity of demand. They are not guarantees or predictions. Every simulation surface in the app explicitly presents its assumptions and limitations.

---

## C. Supported and Planned Decision Categories

| Category | Status | Evidence |
|---|---|---|
| **Pricing** (constant-elasticity demand model) | **Implemented** (dashboard at `/dashboard` and each business's Products page; results update only on explicit Run) | `src/features/simulation/`, `src/engines/pricingConstantElasticity/` |
| Scenario persistence & comparison (save/load/compare simulations per business) | **Planned — not started** | `src/domain/entities/scenario.js` defines the `Scenario` entity and validation only; it has no repository collection, no persistence path, and no UI. `ScenarioRun` (immutable saved result snapshots) does **not exist** anywhere in the codebase — planned. |
| Inventory | Planned — not started | No code |
| Marketing | Planned — not started | No code |
| Staffing | Planned — not started | No code |
| Expansion | Planned — not started | No code |
| Financial decisions | Planned — not started | No code |

The business workspace already reserves a `scenarios` section per business (`src/features/workspace/workspaceRoutes.js`), currently rendered as a "Coming soon" placeholder (`src/pages/WorkspacePlaceholderPage.jsx`).

**Phase 5A A1 (now UI-wired on the business Products page):** `src/features/simulation/domain/salesBaseline.js` and `simulationSelection.js` add duration-weighted sales baselines and business-scoped simulator workbench selection. They are imported by `BusinessPriceSimulator`, so products on `/business/:businessId/products` can be simulated. The dashboard at `/dashboard` (opened from the public landing page at `/`) still uses its own raw-unit data path, and `/business/:businessId/scenarios` remains a placeholder (see §H and §K).

---

## D. Technology Stack

**Actively used (verified by import analysis of `src/` and `tests/`):**

| Concern | Technology | Notes |
|---|---|---|
| Frontend framework | React 19 (`react`, `react-dom`) | Function components + hooks only |
| Language | JavaScript (ESM) with JSX | TypeScript configs exist (`tsconfig*.json`) and `npm run build` runs `tsc -b`, but app code is `.js`/`.jsx`; only the two leftover template files (`src/main.tsx`, `src/App.tsx`) are TypeScript |
| Build tool | Vite 8 + `@vitejs/plugin-react` | `npm run dev` / `npm run build` / `npm run preview` |
| Routing | `react-router-dom` v7 | `BrowserRouter` with workspace-scoped routes |
| Styling | Hand-written plain CSS (`src/index.css`) | BEM-ish custom classes; responsive; RTL-aware. No CSS framework is active |
| Charts / visualization | None (no chart library) | The scenario comparison "chart" is a hand-built CSS bar component (`src/features/simulation/components/ScenarioComparisonChart.jsx`) |
| Persistence | `window.localStorage` | Key `foresight.workspace-data`, JSON with `schemaVersion` |
| Testing | Node.js built-in test runner (`node --test` + `node:assert`) | `tests/*.test.js`; mostly domain/logic, plus server-side static rendering of routes through Vite SSR (`tests/routing.test.js`); no interactive component or end-to-end tests |
| i18n | Hand-rolled dictionary module (`src/i18n/`) | No i18n framework |
| CSV parsing | `papaparse` | `src/features/imports/parsing/csv.js` |
| Excel parsing | `read-excel-file` (`/browser` entry) | `src/features/imports/parsing/excel.js`; cached cell values only, formulas never executed |
| Icons | `lucide-react` | Only visual dependency in use |

**Declared in `package.json` but NOT used anywhere in application or test code:** Material UI, all Radix UI primitives, Supabase (×2 packages), Hono, TanStack Query, i18next (+ detector), Tailwind (also not configured in `vite.config.ts`), recharts, motion, react-hook-form, react-helmet-async, sonner, and several others. **These are not part of the active architecture** and must not be treated as available infrastructure without first wiring them intentionally.

**Quality gates:** `npm test` (node:test suite), `npm run lint` (ESLint 9 flat config, JS + TS), `npm run build` (`tsc -b && vite build`). No CI is configured.

---

## E. Architecture

FORESIGHT is a fully client-side SPA with a layered, unidirectional data flow. There is no backend; `supabase`/`hono` dependencies are declared but unwired.

```
URL (react-router)
  └─> WorkspaceProvider ── resolves active business from pathname + store snapshot
        ├─ workspaceStore (mutations, ownership rules, persistence)
        │     └─ rebuilds an immutable data repository on every commit
        ├─ useSyncExternalStore(subscribe, getSnapshot)
        └─ Context value ──> useWorkspace() ──> Pages & Feature components ──> i18n
```

```mermaid
flowchart TD
    R["App shell & routes<br/>src/App.jsx, src/pages/*"] --> WP["WorkspaceProvider<br/>src/features/workspace/WorkspaceProvider.jsx"]
    R2["Router URL"] --> WP
    WP -- "useSyncExternalStore" --> S["workspaceStore singleton<br/>src/data/store/createWorkspaceStore.js"]
    S -- "rebuild per revision" --> REP["Immutable repository<br/>src/data/repositories/createDataRepository.js"]
    SEED["Seed data (never persisted)<br/>src/data/seed/, src/data/adapters/"] --> REP
    S -- "user records only" --> LS[("localStorage<br/>foresight.workspace-data")]
    REP -- "validate + index" --> DOM["Domain layer<br/>src/domain/"]
    UI["Pricing simulator UI<br/>src/features/simulation/components/"] --> RUN["simulationRun.js<br/>explicit run + frozen snapshot"]
    RUN --> CALC["simulatePriceChange.js<br/>src/features/simulation/domain/"]
    A1["salesBaseline.js + simulationSelection.js<br/>src/features/simulation/domain/"] --> BPS["BusinessPriceSimulator<br/>business Products page"]
    BPS --> UI
    ENG["Engine contract + pricing engine<br/>src/engines/"] --> CALC
    ENG -. "wrapped but not yet called by UI (tests only)" .-> UI
    WP --> FEAT["Feature modules<br/>dashboard / simulation / imports / management"]
```

### Layer responsibilities

| Layer | Path | Responsibility |
|---|---|---|
| **Entry & routing** | `index.html` → `src/main.jsx` → `src/App.jsx` | Pre-paint language/direction bootstrap; provider stack (`LanguageProvider > BrowserRouter > WorkspaceProvider > App`); route table incl. per-business sections and not-found states |
| **Workspace context** | `src/features/workspace/` | `resolveWorkspace(pathname, repository)` resolves the active business and its scoped records; business switching (`businessSwitcher.js`); route parsing (`workspaceRoutes.js`); display localization (`businessDisplay.js`) |
| **Domain** | `src/domain/` | Entities + validators (`entities/*.js`), shared primitives (`validation.js`), schema constants (`constants.js`), `DomainValidationError`. Pure, framework-free, no I/O |
| **Simulation engines** | `src/engines/` | Versioned engine contract (`simulationEngine.js`) + the constant-elasticity pricing engine. See §H |
| **Repositories** | `src/data/repositories/` | Read-only, in-memory, rebuilt per data revision; validates every record and cross-record integrity at build time; backend-independent factory (`createDataRepository.js`) |
| **Seed data** | `src/data/seed/`, `src/data/adapters/`, `src/data/products.js`, `src/data/store.js` | Immutable demo fixtures; legacy Northstar data adapted into domain entities; hand-written synthetic businesses with real Arabic names |
| **Persistence & store** | `src/data/persistence/localDataPersistence.js`, `src/data/store/` | The only mutation path: ownership enforcement, atomic rebuilds, localStorage persistence, corrupt/incompatible detection, `resetLocalData()` |
| **Feature components** | `src/features/{dashboard,simulation,imports,management}/` | Dashboard metrics & catalog UI; pricing simulator (dashboard and business Products-page wrapper); CSV/XLSX import pipeline; form entity factories, language-aware feedback renderer, and shared form controls |
| **Shared UI** | `src/Components/` | `Sidebar`, `TopBar` (with business switcher + language switcher), `DataStatusBanner`, `PageShell`, `Brand`, `EmptyState` |
| **Localization** | `src/i18n/` | Dictionary lookup with English fallback, interpolation, RTL/LTR direction, persisted language choice |
| **Pages** | `src/pages/` | Dashboard, Businesses, BusinessOverview, Products, Sales, Imports, NotFound variants, Scenarios/Settings placeholders |

**Known layering exceptions (documented, not yet refactored):** `src/engines/pricingConstantElasticity/engine.js` imports from `src/features/simulation/domain/`, and `simulatePriceChange.js` imports the default elasticity from `src/data/reference/`. The engine layer is currently consumed only by tests (see §H and §K).

---

## F. Domain Model

All entities live in `src/domain/entities/` and carry `createdAt` / `updatedAt` (ISO date-time strings) plus `schemaVersion: 1` (`DOMAIN_SCHEMA_VERSION` in `src/domain/constants.js`).

### Business (`business.js`)
`id`, `slug`, localized `name {en, ar?}`, `type` (string; seeds use `'retail'`), `status: 'active' | 'archived'`, `baseCurrency` (ISO 4217), `defaultLocale: 'en' | 'ar'`, `timezone`, `profile { legalName?, description?, location? {label, city?, region?, country?, address?}, ownerName? }`, `settings { fiscalYearStartMonth?, defaultSalesGranularity? }`.
User-created businesses additionally carry `isSyntheticDemo: false` (enforced by the store); demo businesses carry `isSyntheticDemo: true`. This flag is intentionally outside formal validation — it is an application-level ownership marker.

### Product (`product.js`)
`id`, **nullable** `businessId` with a discriminated `scope: 'business' | 'benchmark'` — business products **require** a `businessId`; benchmark products **require** `businessId === null`. `sku`, localized `name`, optional localized `category` / `description`, `status`, `Money` objects `{amount, currency}` for `price` (> 0), `unitCost` (≥ 0), optional `suggestedPrice` (> 0), optional `priceElasticity` (any finite number), optional `visual {tone?, monogram?}`, `source { kind: 'seed' | 'manual' | 'import', importBatchId? }`.

### SalesRecord (`salesRecord.js`)
`id`, `businessId`, `productId`, `period { start, end, granularity: 'day'|'week'|'month' }` with `start ≤ end` enforced, `unitsSold ≥ 0`, optional `returnsUnits ≥ 0`, optional `recordedRevenue` / `discounts` (Money; currency must match the record currency), `currency`, `source { kind: 'seed'|'manual'|'csv'|'excel'|'pos', importBatchId? }`.
Note: the store currently stamps **all** user records — manual and imported alike — with `source.kind: 'manual'` (`src/data/store/createWorkspaceStore.js`, `importRecords`), so csv/excel provenance is declared in the model but not yet written in practice.

### Scenario (`scenario.js`) — *defined, not yet used*
`id`, `businessId`, `name`, optional `description`, `engine { id, version }`, `scope { type: 'product'|'portfolio'|'business', productIds?, salesRecordIds? }` (product/portfolio scopes require ≥ 1 `productIds`), opaque `inputs`, `currency`, `status: 'draft'|'saved'|'archived'`, optional `tags`, `parentScenarioId`, `createdBy`.
The entity and its validation are complete and unit-tested, but there is **no** repository collection, persistence path, or UI for scenarios yet. **`ScenarioRun` does not exist** — immutable saved simulation results are a planned later Phase 5A concept (see `IMPLEMENTATION_STATUS.md`).

### Relationships and enforced invariants

```
Business 1──* Product 1──* SalesRecord      (all strictly business-scoped)
Business 1──* Scenario                       (defined; storage/UI pending)
Product (scope='benchmark', businessId=null) (standalone; never persisted)
```

Cross-record rules are enforced by `src/data/repositories/validateDatasetIntegrity.js`:

- Business products must reference an existing business.
- Product `price` / `unitCost` / `suggestedPrice` currencies must equal the business `baseCurrency`.
- Every sales record must reference an existing business **and** an existing product **of that same business** (no cross-business references).
- Sales record currency (and any embedded Money) must match the business base currency.

Money is always `{amount, currency}`; human-readable text is always `LocalizedText {en, ar?}`. Value objects and validators are in `src/domain/validation.js`.

---

## G. Data Management

### Demo seed data
Defined in `src/data/seed/`. The fictional **Northstar Supply** business is adapted from the untouched legacy preview data (`src/data/store.js`, `src/data/products.js`) through `src/data/adapters/` so its product values and monthly units are byte-for-byte the original preview values. Two additional explicitly synthetic businesses — **Cedar & Clay Studio** (EUR, Porto) and **Harbor Light Goods** (CAD, Halifax) — are hand-written fixtures with genuine Arabic names (`src/data/seed/syntheticDemoSeed.js`), each with 3 products and 3 monthly sales records (January 2024). All seeds carry `isSyntheticDemo: true`, fixed sentinel timestamps (`2024-01-01T00:00:00.000Z`), and are **immutable**: the store rejects any mutation targeting a seed ID (`seed_record_immutable`, `seed_business_locked`) and seed records are never written to storage.

The standalone Coffee reference benchmark (`src/data/reference/coffeeBenchmark.js`) is deliberately kept **outside** the repository layer so the pricing simulator keeps its own dataset.

### User-created data
Persisted to `localStorage` under `foresight.workspace-data` as `{ schemaVersion: 1, savedAt, businesses[], products[], salesRecords[] }`. On load, every persisted record is re-validated: businesses must be `isSyntheticDemo === false`; products/sales must have `source.kind === 'manual'`; nothing may attach to a demo business. Violations mark the dataset corrupt (see below).

### Retrieval
`createDataRepository({businesses, products, salesRecords})` (`src/data/repositories/createDataRepository.js`) builds a frozen, indexed, read-only repository (`getAll` / `getById` / `getByBusinessId`, plus `businesses.getSummary`). The workspace store rebuilds it from `seeds + userData` on every mutation; React reads it through `useSyncExternalStore` → `WorkspaceProvider` → `useWorkspace()`.

### Business-scoped isolation
Products/sales are indexed by `businessId` and queried exclusively via `getByBusinessId(businessId)` (`src/features/workspace/resolveWorkspace.js`). Referential integrity additionally makes cross-business product references impossible at construction time. UI components never receive another business's records.

### Persistence behavior (`src/data/store/createWorkspaceStore.js`)
- Storage availability is detected with an explicit write-probe (`getBrowserStorage`), not a feature check — private-browsing modes that accept `localStorage` but reject writes are handled.
- **Imports are all-or-nothing:** the candidate dataset is written to storage *before* being swapped into memory, so a storage failure can never expose a partial import.
- **Single mutations** swap memory first, then persist; a write failure keeps the session alive and raises a dismissible `persistenceError` banner (`src/Components/layout/DataStatusBanner.jsx`). This asymmetry is deliberate and documented in code comments.

### Validation and integrity
Entity-level validation runs at both boundaries: form/entity factories (`src/features/management/entityFactory.js`) return structured errors for UI display, and repositories run `assertX` fail-fast validation plus `validateDatasetIntegrity` at build time so invalid data can never reach components.

### Corrupted or incompatible stored data (`src/data/persistence/localDataPersistence.js`)
Classified outcomes: `corrupt_json`, `invalid_shape`, `missing_schema_version`, `unsupported_version`, `incompatible_version` (written by a newer app version), and store-level `validation_failed`. Any of these sets `loadStatus` to `corrupt` or `incompatible`, which **locks every write** (`storage_locked`) and renders a full-width banner offering an explicit, confirmed **reset** (`resetLocalData()`), which clears storage and returns the app to seeds-only state. Missing storage falls back to a functional in-memory session (`loadStatus: 'unavailable'`).

---

## H. Simulation Architecture

**Implemented today:** one decision engine — the **constant-elasticity pricing model**.

### Single calculation source (do not duplicate or modify)

`src/features/simulation/domain/simulatePriceChange.js` is the one and only implementation of the math. The formula:

```
Q1 = Q0 × (P1 / P0)^E
```

- `Q0` — current monthly quantity (`currentQuantity`)
- `P0` / `P1` — current and proposed prices (both > 0)
- `E` — price elasticity (default **−1.2**, `src/data/reference/coffeeBenchmark.js`)

**Inputs** (validated; violations throw typed `TypeError` / `RangeError`): `currentPrice > 0`, `proposedPrice > 0`, `unitCost ≥ 0`, `currentQuantity ≥ 0`, `priceElasticity` finite.

**Outputs:** `current` and `proposed` metric sets — `price`, `unitCost`, `quantity`, `revenue = P × Q`, `totalCost = unitCost × Q`, `grossProfit = revenue − totalCost`, `profitMargin = grossProfit / revenue × 100` — plus per-metric `changes { difference, percentChange, direction }` (epsilon `1e-9`, sign-safe percentage denominator) and `assumptions { priceElasticity, unitCostConstant: true, priceRatio }`. Full floating-point precision is preserved internally; rounding happens only at display time (`src/utils/formatSimulationMetrics.js`, `src/utils/formatCurrency.js`).

**Embedded assumptions (surfaced to the user in the UI, `SimulationAssumptions.jsx`):**
- Elasticity is **held constant** and is an *assumption*, unless supported by the user's own validated business data. Every seed product's elasticity is an illustrative guess, stated as such in `src/data/products.js`.
- Unit cost stays constant across the price change.
- No competitor responses, seasonality, promotions, income shifts, or inventory constraints are modeled.

### Sales baseline (`src/features/simulation/domain/salesBaseline.js`) — Phase 5A A1, domain only

`computeSalesBaseline(salesRecords, { productId })` converts one product's sales records into a monthly demand estimate for the pricing model. It is unit-tested and used by `BusinessPriceSimulator` on the business Products page; the dashboard still feeds its simulator a raw sum of `unitsSold` (see “Current simulator data path” below).

- **Duration weighting:** total observed units ÷ total observed months. Records are weighted by the time they cover, never by record count. Calendar-aligned `month` records count exact calendar months (28–31 days = one month); all other records use actual observed days ÷ `AVG_DAYS_PER_MONTH` (365.2425 / 12).
- **Coverage and confidence:** fewer than 28 observed days ⇒ no automatic estimate (`monthlyUnits: null`, `confidence: 'none'`). At least 89 observed days (a quarter), at least 75% span coverage, and no span mismatches ⇒ `adequate`; otherwise a finite estimate is returned with `low` confidence. Missing periods are never imputed as zero.
- **Conflicts:** overlapping or duplicate periods invalidate the automatic baseline (`monthlyUnits: null`, `confidence: 'none'`) and are reported through warnings. Records are sorted first, so results are order-independent.
- **Units basis:** baselines use gross `unitsSold`; `returnsUnits` are reported but never deducted (`BASELINE_UNITS_BASIS = 'gross'`).
- **Granularity:** `day`/`week`/`month` are validated; a declared granularity that contradicts the actual span is flagged (`period_span_mismatch`) and caps confidence rather than dropping the record.
- **Output:** `{ monthlyUnits, confidence, unitsBasis, warnings, totals, coverage }`. Warning codes include `no_sales_history`, `insufficient_history`, `limited_history`, `sparse_history`, `duplicate_period`, `overlapping_periods`, `period_span_mismatch`, `mixed_granularity`, and `zero_observed_demand`.

### Workbench selection (`src/features/simulation/domain/simulationSelection.js`) — Phase 5A A1, UI-wired on the business Products page

`buildSimulationWorkbench(products, salesRecords, { businessId })` maps one active business's domain products into simulator-shaped view models and attaches each product's `baseline`. It throws on any record/product from another business and on benchmark products, so data cannot leak across workspaces. `resolveSimulationProduct(product, { manualMonthlyUnits })` returns the quantity the simulator may use: an explicit manual baseline wins (recorded as `source: 'user'`); otherwise a positive computed baseline is used (`source: 'computed'`); a null/zero baseline returns `manual_baseline_required` rather than an invalid quantity. Products without their own `priceElasticity` are marked `elasticitySource: 'assumed'`. `localizeWorkbenchProducts` and the default-product/price helpers support display and initial selection. These exports power `BusinessPriceSimulator` on `/business/:businessId/products`.

### Current simulator data paths (UI)

- **Business Products page:** `BusinessPriceSimulator` builds the workbench from the active business's scoped `products` and `salesRecords`, localizes it, resolves the selected product (including any session-only manual baseline), and renders the existing `PricingSimulator` against the resolved product. The panel discloses baseline source, confidence, coverage, warnings, the returns rule, and whether elasticity was supplied or assumed. The manual monthly baseline lives only in component state and is never persisted. A per-product “Simulate price” action selects the product; closing or switching business clears the selection.
- **Dashboard:** `DashboardPage` reads the active workspace (at `/dashboard`, the default seed business) and maps products with `toDashboardProducts` (`src/features/dashboard/domain/toDashboardProducts.js`), which sets `monthlySales` to the **raw sum of `unitsSold`** across the business's records — not the duration-weighted baseline above.

In both paths, `PricingSimulator` keeps editable inputs separate from the last executed run in `simulationRun.js`: only form submission calls `runSimulation` → `evaluatePriceSimulation` → `simulatePriceChange`, and a successful run stores a frozen snapshot of all six effective inputs (product ID, current price, unit cost, current quantity, effective elasticity, proposed price). Editing inputs never recalculates; a result is shown only for its product and is marked stale when any of the six inputs differs from the snapshot. No result or scenario is persisted.

### Engine contract and wrapper

`src/engines/simulationEngine.js` defines a versioned contract (`ENGINE_CONTRACT_VERSION = 1`): engine identity, input validation, result-shape validation, and result/engine identity match. `src/engines/pricingConstantElasticity/engine.js` (`pricing.constant-elasticity` v1.0.0) **delegates to `simulatePriceChange.js`** — the math is not duplicated.

**Current wiring status:** the UI (`PricingSimulator.jsx`) calls `simulatePriceChange.js` directly; the engine wrapper is exercised only by tests (`tests/pricingConstantElasticityEngine.test.js`, `tests/simulationEngineContract.test.js`). Wiring scenario persistence through the engine layer is a planned later Phase 5A step — see `IMPLEMENTATION_STATUS.md`.

### Reference benchmark
Coffee, 1,000 → 1,200 YER, E = −1.2, unit cost 600, 50 units/month (`src/data/reference/coffeeBenchmark.js`). It is a loadable demo scenario in the simulator, kept outside the repository layer on purpose.

---

## I. Localization and UI

- **Languages:** English (`en`, default) and Arabic (`ar`). `SUPPORTED_LOCALES` in `src/domain/constants.js`.
- **Public entry points:** `/` renders the standalone, localized landing page (`src/pages/LandingPage.jsx`) outside the workspace shell; `/dashboard` renders the existing dashboard with the sidebar and top bar.
- **Direction:** Arabic renders RTL, English LTR. The direction is applied to `<html>` **before first paint** by an inline script in `index.html` (reads `foresight.language` from storage) and kept in sync by `src/i18n/LanguageProvider.jsx`. RTL-aware components use `bdi`/`dir="ltr"` wrappers for numerals and formulas, and logical `directional-icon` classes for mirroring arrows.
- **Translation architecture:** hand-rolled. `src/i18n/index.js` provides `translate(language, key, params, fallback)` — dotted-key dictionary lookup with English fallback, `{token}` interpolation, and caller-supplied fallback. Dictionaries: `src/i18n/translations/en.js` and `ar.js` (mirror-structured). A hook (`useLanguage`) exposes `t`, `productText`, `language`, `direction`, `setLanguage`.
- **Entity-name localization:** demo entities get dictionary translations via `products.<id>.name/category` and `businessDisplay.<id>.*` keys; user-created entities fall back to their stored English text (or Arabic text when provided on the entity itself, e.g. synthetic demo products).
- **Language-aware management feedback:** the Products, Businesses, and Sales pages store language-neutral descriptors (`{ type: 'success', messageKey }` or `{ type: 'error', error }`) and render them through `FeedbackNotice`, which calls `resolveFeedbackMessage(feedback, t)` during render. A visible notice therefore re-translates when the user switches language instead of keeping stale text.
- **UI conventions:** plain CSS with BEM-ish naming (`src/index.css`); consistent page chrome via `PageShell` + `TopBar` + `Sidebar`; inline validation messages tied to stable error codes (`src/features/management/formErrors.js`) so the same failure reads correctly in both languages; destructive actions always use `InlineConfirm`; accessible controls (aria labels, `role="alert"`/`"status"`, keyboard-reachable forms).

---

## J. Important Architectural Decisions (preserve these)

1. **Business data isolation.** All business record access is scoped through business-indexed repository queries and integrity-checked references. Never read records across businesses; never bypass `getByBusinessId`.
2. **Currency consistency.** Every monetary value carries an explicit ISO 4217 currency and must match its business `baseCurrency`; the business currency cannot change while products or sales records exist.
3. **Demo data vs. user data.** Seed/demo records are immutable, re-injected on every store rebuild, and never persisted. Only user-created records (`source.kind: 'manual'`, `isSyntheticDemo: false`, never attached to a demo business) are written to storage. Demo businesses always remain available for exploration.
4. **Domain logic is UI-free.** Entities, validation, entity factories, import analysis, and simulation math are pure modules testable under `node:test` without React. Keep React components as thin adapters.
5. **Backend-independent repositories.** Data access goes through the `createDataRepository` factory contract (`getAll`/`getById`/`getByBusinessId`/`getSummary`). A future backend must implement the same contract rather than leak transport concerns into UI.
6. **Simulation honesty.** Estimates must always be presented with their assumptions and limitations; elasticity is an assumption unless the user's own validated data supports it. Never present conditional estimates as predictions.
7. **Single calculation source.** All pricing math lives in `src/features/simulation/domain/simulatePriceChange.js`. Engines wrap it; nothing re-implements it. Do not modify the formula or existing behavior.
8. **Atomic imports.** Import batches must remain all-or-nothing (persist-before-swap). Do not weaken this.
9. **Persistence versioning.** Stored user data is versioned (`WORKSPACE_DATA_SCHEMA_VERSION`). Any schema change requires an explicit, tested migration strategy — unknown or future versions must fail safe into a locked state, never silently reset user data.
10. **Compatibility constraint (legacy preview).** The Northstar seed must keep its exact legacy product values and monthly units (they are the original public preview data); adapters preserve them. The Coffee benchmark scenario (1,000 → 1,200 YER, E = −1.2) must remain loadable.
11. **Sales baseline integrity (Phase 5A A1).** Automatic monthly demand is duration-weighted, never a per-record average or a count of records. Overlaps/duplicates invalidate the estimate; missing periods are not zero; returns are not deducted. Any UI that adopts the baseline must disclose `low` confidence and must not silently substitute the dashboard's raw unit sum. Do not modify `simulatePriceChange.js` to accommodate baseline wiring.
12. **Language-aware feedback.** Management feedback state stores translation keys or raw errors, never pre-translated display strings. Render it through `FeedbackNotice`/`resolveFeedbackMessage` so a visible notice follows the active language. Preserve key-based storage when adding new management messages.

---

## K. Current Limitations (confirmed by inspection)

1. **The pricing simulator is only reachable on the dashboard (`/dashboard`), reached from the public landing page (`/`), which always resolves to the default seed business (Northstar Supply).** User-created businesses have products/sales/imports sections but their `scenarios` section is a placeholder — i.e., a real owner cannot yet run simulations on their own data. Phase 5A A1 added the sales-baseline and workbench-selection domain modules, but they are not imported by the UI. This remains the principal product gap (Phase 5A A2).
2. **No scenario persistence.** The `Scenario` entity exists but nothing saves, lists, or compares scenarios yet; `ScenarioRun` does not exist.
3. **Engine layer not wired into the UI** — production code bypasses `runSimulationEngine`; the contract is test-only today.
4. **Import provenance is lost:** imported records are stamped `source.kind: 'manual'` despite the model declaring `csv`/`excel` kinds.
5. **No data export or backup.** Recovery from a corrupt store is a full reset (data loss). Nothing leaves the device, by design, but that also means nothing is recoverable.
6. **No multi-tab synchronization.** Two tabs on the same profile will last-write-win silently.
7. **Formatting is locale-hardcoded** to `en-US` number formatting even in Arabic RTL mode (Western digits/decimal separators), and a few currency-specific heuristics (e.g. YER rounding) live in UI components rather than shared formatters.
8. **Testing is mostly logic-only.** 201 node tests pass across 16 files (`tests/`); `routing.test.js` performs server-side static rendering of routes through Vite SSR, but there are no interactive component or end-to-end tests, and no CI.
9. **Dependency hygiene:** many declared packages are unused (see §D), including a full UI-kit and backend stack — install weight, audit surface, and confusion risk.
10. **Dead template files** remain: `src/main.tsx`, `src/App.tsx` (the only TypeScript in `src/`), `src/App.css` (empty), and the only import of Bootstrap CSS (inside the unused `main.tsx`). The real entry is `src/main.jsx`.
11. `src/data/store.js` and the `businessRegistry`/seed-only `dataRepository` singletons (`src/features/workspace/businessRegistry.js`, `src/data/repositories/dataRepository.js`) expose static seed-only snapshots; live data must always come from the workspace store. New code must not import the seed-only snapshots.
12. **Phase 5A A1 is not UI-wired.** `salesBaseline.js` and `simulationSelection.js` are imported only by their tests; the dashboard still computes `monthlySales` as the raw summed `unitsSold` (`toDashboardProducts.js`), so coverage, confidence, overlap, and manual-baseline rules do not affect the live simulator.
13. **Not-found workspaces still expose global metadata.** `resolveWorkspace` returns `businesses` and `defaultBusiness` even when `isNotFound` is true (scoped products/sales are empty and `summary` is `null`). `App.jsx` renders `BusinessNotFoundPage` instead of workspace routes, so the fallback is not displayed, but consumers of `useWorkspace()` can still read it. Keep route-level guards in place.
14. **Production bundle warning.** `npm run build` succeeds, but Vite warns that a chunk exceeds 500 kB (main JS ≈ 537 kB, ≈ 156 kB gzip). No code-splitting has been applied.

---

## L. Documentation Maintenance

This file describes **identity, architecture, and long-term behavior**. Update it when:

- An architectural decision or layer boundary changes (e.g., a backend is introduced, the engine layer is wired into the UI).
- A core domain model changes (new entity, changed invariants, schema-version migration).
- A technology choice changes (added/replaced frameworks, persistence mechanism, test stack).
- The product vision or supported decision categories materially change (a new module becomes implemented).

Do **not** use this file as a changelog or task tracker — record phase-by-phase progress, verification evidence, and roadmap state in [`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md). Whenever you change code in a way covered above, update both documents in the same change and refresh the "Last verified" line.
