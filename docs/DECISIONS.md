# FORESIGHT — Significant Technical Decisions

This document records decisions that shape the current implementation. It is not
a complete history. Where a reason was not recorded at the time, that is stated
explicitly rather than reconstructed.

## D1 — Client-side, local-first application

- **Decision:** FORESIGHT runs entirely in the browser. There is no backend, API,
  account system, or cloud persistence.
- **Reason:** The product is designed for independent retailers who should not
  need an account or upload business data. Source: the application structure and
  persistence design in `src/data/` and `src/main.jsx`. Historical rationale
  beyond this is not recorded.
- **Consequences:** Data is limited to one browser origin, there is no multi-device
  sync, and recovery from corrupt storage is a destructive reset.
- **Date:** Not recorded.

## D2 — Modular monolith with feature folders

- **Decision:** Keep one React application organized by domain, data, feature, and
  page directories rather than introducing services, micro-frontends, or a plugin
  system.
- **Reason:** The repository currently implements a single React application; no
  historical rationale for choosing a modular monolith over another structure is
  recorded. Its feature folders provide cohesion and testable boundaries.
- **Consequences:** Features can be developed and tested independently, but shared
  modules and dependency direction must be maintained deliberately.
- **Date:** Not recorded.

## D3 — Business-scoped data isolation

- **Decision:** All business records are queried and mutated within one active
  business. Cross-business references are rejected.
- **Reason:** Workspaces represent separate businesses; mixing records would be a
  correctness and privacy failure.
- **Consequences:** Repositories use `getByBusinessId`; dataset integrity rejects
  cross-business products/sales/scenarios; UI receives only scoped records.
- **Source:** `src/features/workspace/resolveWorkspace.js`,
  `src/data/repositories/validateDatasetIntegrity.js`,
  `src/data/store/createWorkspaceStore.js`.
- **Date:** Not recorded.

## D4 — Seed/demo data is immutable and never persisted

- **Decision:** Seeded demonstration businesses, products, and sales are injected
  at runtime. Only user-created records are written to `localStorage`.
- **Reason:** Demo data must remain stable and must not mix with real user records.
- **Consequences:** Demo businesses are read-only; user records cannot attach to
  seed businesses; seed data is re-injected on every store rebuild.
- **Source:** `src/data/seed/`, `src/data/store/createWorkspaceStore.js`,
  `src/data/adapters/`.
- **Date:** Not recorded.

## D5 — Read-only repository factory plus a central workspace store

- **Decision:** Components read through a read-only repository and mutate through
  `workspaceStore` actions.
- **Reason:** A repository contract allows a future backend to replace data access
  without leaking transport concerns into components. The store centralizes
  validation, ownership, and persistence.
- **Consequences:** The store is the only mutation path; the repository is rebuilt
  after mutations; seed-only repository singletons must not be used in live UI.
- **Source:** `src/data/repositories/createDataRepository.js`,
  `src/data/store/createWorkspaceStore.js`.
- **Date:** Not recorded.

## D6 — Constant-elasticity pricing as the single calculation source

- **Decision:** All pricing math uses `Q1 = Q0 × (P1 / P0)^E` and the metric
  calculations in `src/features/simulation/domain/simulatePriceChange.js`.
- **Reason:** One formula source prevents drift between simulator UI, engine
  validation, and saved-scenario validation.
- **Consequences:** UI and engine adapters must call the shared calculation. Do not
  reimplement pricing formulas in components.
- **Source:** `simulatePriceChange.js`; comments in
  `src/engines/pricingConstantElasticity/engine.js`.
- **Date:** Not recorded.

## D7 — Explicit simulation runs and frozen input snapshots

- **Decision:** Editing simulator inputs never recalculates. A result is produced
  only by an explicit run. The last successful result stores a frozen snapshot of
  six effective inputs and is marked stale when any input changes.
- **Reason:** This prevents accidental recomputation and makes displayed results
  traceable to the inputs that produced them.
- **Consequences:** Invalid or changed inputs do not silently replace a previous
  result; the UI must show stale/error state.
- **Source:** `src/features/simulation/domain/simulationRun.js`,
  `src/features/simulation/components/PricingSimulator.jsx`.
- **Date:** 2026-12-06 (commit `ab84139`, “feat(simulation): require explicit runs
  and detect stale results”).

## D8 — Duration-weighted sales baseline

- **Decision:** Automatic monthly demand is total observed units divided by
  observed months. Records are weighted by duration, not by record count.
  Confidence is derived from coverage and consistency. Overlaps/duplicates
  invalidate the automatic baseline; missing periods are not imputed as zero;
  returns are not deducted.
- **Reason:** Daily and weekly records must not be treated as monthly totals, and
  sparse/conflicting data must lower confidence rather than produce a falsely
  precise quantity.
- **Consequences:** `computeSalesBaseline` returns `monthlyUnits`, `confidence`,
  `warnings`, `coverage`, and `unitsBasis`. The business simulator requires a
  manual baseline when automatic demand is unavailable or zero. The dashboard does
  not use this baseline.
- **Source:** `src/features/simulation/domain/salesBaseline.js`.
- **Date:** 2026-12-05 (commits `85223c4` and `bfdb6c1`, A1 domain work).

## D9 — Hand-rolled EN/AR localization with RTL

- **Decision:** Use a small local dictionary module and a React language provider
  instead of an i18n framework.
- **Reason:** The current implementation supports two locales with a small
  dictionary module. The historical rationale for not choosing an i18n framework is
  not recorded.
- **Consequences:** Dictionaries must stay structurally mirrored; all visible text
  uses `t(...)`; Arabic direction is applied before first paint via `index.html`.
- **Source:** `src/i18n/`, `src/i18n/translations/`, `index.html`.
- **Date:** Arabic support entered in commit `cdcd381` (2026-11-30); the exact
  decision date within that work is not recorded.

## D10 — Vercel SPA rewrite

- **Decision:** Use a catch-all rewrite to `/index.html` in `vercel.json` so
  React Router deep links resolve on Vercel.
- **Reason:** The application uses client-side routing.
- **Consequences:** Deep links work on Vercel, but the rewrite must not interfere
  with static assets; verify `/assets/*` and public files after deployment.
- **Source:** `vercel.json`.
- **Date:** 2026-12-06 (commit `27b9382`, “fix(deploy): add Vercel SPA routing
  rewrite”).

## D11 — Workspace data schema v2 with lazy v1 migration

- **Decision:** Persist user data as schema v2 with a `scenarios` collection.
  Migrate v1 payloads in memory by adding `scenarios: []`; write v2 only on the
  next successful mutation.
- **Reason:** ScenarioRun persistence requires an additive collection, but existing
  v1 workspaces must load without data loss. Lazy migration avoids a startup write.
- **Consequences:** v1 remains on disk until the next mutation; future versions are
  incompatible and preserved; older app versions cannot read v2 data. The stored
  shape is `{ schemaVersion, savedAt, businesses, products, salesRecords, scenarios }`.
- **Source:** `src/data/persistence/localDataPersistence.js`,
  `src/data/persistence/migrations.js`.
- **Date:** 2026-12-08 (commit `d8663a8`).

## D12 — ScenarioRun snapshots are historical and immutable

- **Decision:** A saved scenario stores its own product identity, effective inputs,
  baseline context, assumptions, and exact result. It is not recalculated from
  current product data.
- **Reason:** Changing a product's price, cost, sales history, or elasticity later
  must not change a historical decision. A deleted product must not delete its
  history.
- **Consequences:** `ScenarioRun` stores `productId` as a historical reference plus
  a product snapshot; product deletion is allowed; business deletion is blocked
  while scenarios exist. Snapshots are deep-frozen. There is no scenario UI yet.
- **Source:** `src/domain/entities/scenarioRun.js`,
  `src/data/store/createWorkspaceStore.js`,
  `src/data/repositories/validateDatasetIntegrity.js`.
- **Date:** 2026-12-08 (commit `d8663a8`).

## D13 — Result-consistency validation with scale-aware tolerance

- **Decision:** Validate stored result metrics and changes against the engine's
  own calculations using `Number.EPSILON * 32 * max(1, |actual|, |expected|)`.
- **Reason:** Structured validation alone admitted mathematically inconsistent
  result snapshots. Recomputation with a small relative tolerance rejects tampered
  or corrupt history without rejecting genuine floating-point output.
- **Consequences:** ScenarioRun validation recomputes revenue, cost, profit, margin,
  changes, and price ratio; genuine engine output, zero-revenue cases, fractional
  demand, and extreme finite values remain valid.
- **Source:** `src/engines/pricingConstantElasticity/engine.js`,
  `src/domain/entities/scenarioRun.js`.
- **Date:** 2026-12-08 (committed with `d8663a8`).

## D14 — Dashboard remains a demonstration surface

- **Decision:** The dashboard at `/dashboard` uses the seeded demonstration
  business and raw summed `unitsSold`; the business Products page is the
  user-business pricing workflow.
- **Reason:** This separation exists in the current implementation. The original
  rationale is not recorded in the repository.
- **Consequences:** Dashboard metrics and business-simulator baselines can differ.
  The dashboard must not be presented as user-business analytics. Future work
  should align or explicitly label the definitions.
- **Source:** `src/pages/DashboardPage.jsx`,
  `src/features/dashboard/domain/toDashboardProducts.js`,
  `src/features/simulation/components/BusinessPriceSimulator.jsx`.
- **Date:** Not recorded.

## D15 — Hand-written CSS; no active UI framework

- **Decision:** Styling is plain CSS in `src/index.css`; MUI, Tailwind, Radix, and
  other declared UI packages are not active in the application.
- **Reason:** The active stack uses the existing CSS system. Historical rationale
  for keeping the unused dependencies is not recorded.
- **Consequences:** Reuse existing CSS classes and patterns. Do not assume declared
  UI packages are configured or available.
- **Source:** `src/index.css`, `package.json`, application imports.
- **Date:** Not recorded.

## Planned workstreams and open items

The following are planning topics or observations, not adopted architecture decisions:

- **Pricing-domain extraction (workstream A)** is proposed, not implemented. The
  target neutral module path and whether production execution should use
  `runSimulationEngine` remain undecided.
- **New Product Pricing Advisor (workstream B)** is planned, not implemented. The
  proposed first iteration uses session-only inputs; any persistence or schema
  change is pending a separate decision.
- The generic `Scenario` entity remains unused in production; `ScenarioRun` is the
  persisted pricing-scenario model. Its data-layer foundation exists, but there is
  no scenario save/list/detail/compare UI.
- User-business trend analytics are planned but not implemented.
