# FORESIGHT — Architecture

> Product scope and workflows: [PROJECT_OVERVIEW.md](./PROJECT_OVERVIEW.md).
> Local setup and conventions: [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md).

## 1. Architectural style

FORESIGHT is a **client-side modular monolith**. It has:

- one React application;
- one in-browser workspace store;
- one immutable repository built from seed data plus user data;
- no backend, API, authentication, or cloud persistence.

The design favors plain modules, explicit data flow, and small pure functions
over frameworks or infrastructure.

## 2. Runtime data flow

```mermaid
flowchart TD
    URL["React Router URL"] --> LP["LanguageProvider"]
    LP --> WP["WorkspaceProvider"]
    WP --> ST["workspaceStore"]
    ST --> REPO["Immutable repository"]
    REPO --> PAGES["Pages and feature components"]
    PAGES --> I18N["i18n dictionaries"]
    ST --> LS[("localStorage\nforesight.workspace-data")]
    SEEDS["Seed data (runtime only)"] --> REPO
```

1. `src/main.jsx` mounts `LanguageProvider > BrowserRouter > WorkspaceProvider > App`.
2. `WorkspaceProvider` reads the current pathname and the store snapshot, then
   calls `resolveWorkspace(pathname, repository)`.
3. The active business and its scoped products, sales records, and scenarios are
   passed through React context.
4. Pages read through `useWorkspace()` and mutate through `store.actions`.
5. The store rebuilds an immutable repository and persists user records to
   `localStorage`.

## 3. Directory responsibilities

| Path | Responsibility |
|---|---|
| `src/domain/` | Pure entities, schema constants, validation primitives. No React and no persistence. |
| `src/engines/` | Simulation contract and pricing-engine adapter. The engine delegates to the simulation calculation module. |
| `src/data/persistence/` | `localStorage` read/write, schema versioning, v1 → v2 migration. |
| `src/data/repositories/` | Read-only repository factories, business scoping, integrity validation. |
| `src/data/store/` | The only mutation path: validation, ownership, atomic rebuilds, persistence, reset. |
| `src/data/seed/`, `src/data/adapters/`, `src/data/reference/` | Immutable demonstration fixtures and the Coffee reference scenario. Never persisted as user data. |
| `src/features/workspace/` | Active-business resolution, context provider, switching, route parsing, display localization. |
| `src/features/management/` | Shared CRUD form values, entity factories, validation-error mapping, form controls, feedback, inline confirmations. |
| `src/features/dashboard/` | Demo dashboard metrics, product table, metric cards, product modal. |
| `src/features/simulation/` | Pricing feature: baseline computation, workbench selection, explicit run state, simulator UI, assumptions, comparison chart. |
| `src/features/imports/` | CSV/XLSX parsing, column mapping, row analysis, duplicate/conflict handling, atomic commit batch. |
| `src/pages/` | Route-level composition and page state. |
| `src/Components/` | Shared presentation and application chrome. |
| `src/i18n/` | Hand-rolled EN/AR dictionaries, translation lookup, direction, language persistence. |
| `src/utils/` | Display-only formatting helpers. |

## 4. Business logic ownership

| Logic | Owner |
|---|---|
| Entity shape and field validation | `src/domain/entities/*.js`, `src/domain/validation.js` |
| Form values → entities | `src/features/management/entityFactory.js` |
| Import parsing and row analysis | `src/features/imports/` |
| Business/product/sales/scenario mutation rules | `src/data/store/createWorkspaceStore.js` |
| Cross-record integrity and business isolation | `src/data/repositories/validateDatasetIntegrity.js` |
| Pricing formula and metric calculations | `src/features/simulation/domain/simulatePriceChange.js` |
| Change comparison semantics | `buildMetricComparison` in `simulatePriceChange.js` |
| Baseline normalization | `src/features/simulation/domain/salesBaseline.js` |
| Workbench mapping and manual baseline resolution | `src/features/simulation/domain/simulationSelection.js` |
| Explicit run state and staleness | `src/features/simulation/domain/simulationRun.js` |
| Scenario snapshot validation | `src/domain/entities/scenarioRun.js` |
| Pricing result consistency validation | `src/engines/pricingConstantElasticity/engine.js` |
| Dashboard aggregation | `src/features/dashboard/domain/` |

## 5. Simulation data flow

```mermaid
flowchart TD
    PP["ProductsPage"] --> BPS["BusinessPriceSimulator"]
    BPS --> WB["buildSimulationWorkbench"]
    WB --> SB["computeSalesBaseline"]
    BPS --> RS["resolveSimulationProduct"]
    RS --> PS["PricingSimulator"]
    PS --> RUN["runSimulation / simulationRun"]
    RUN --> EVAL["evaluatePriceSimulation"]
    EVAL --> CALC["simulatePriceChange"]
    CALC --> RESULT["current, proposed, changes, assumptions"]
```

Key behavior:

- `buildSimulationWorkbench` maps one business's products and sales records into
  simulator-ready view models and attaches a baseline per product.
- `resolveSimulationProduct` returns a numeric monthly quantity. A user-provided
  manual baseline wins; otherwise a positive computed baseline is used. A null or
  zero baseline returns `manual_baseline_required`.
- `PricingSimulator` keeps editable inputs separate from the last successful run.
- Only an explicit run calls `runSimulation`. The last result stores a frozen
  snapshot of the six effective inputs and is marked stale when any input changes.
- `simulatePriceChange` is the single source of the pricing formula and metric
  arithmetic.

The dashboard uses a separate demo path:
`toDashboardProducts` → raw summed `unitsSold` → `calculateDashboardMetrics`.
It does **not** use `buildSimulationWorkbench` or the duration-weighted baseline.

## 6. State management

- **Workspace state:** `src/data/store/workspaceStore.js` is a singleton created by
  `createWorkspaceStore`. React subscribes with `useSyncExternalStore`.
- **Context:** `WorkspaceProvider` exposes active business, scoped records, global
  record IDs, all-record collections, data status, persistence errors, and store
  actions.
- **Local UI state:** pages own forms, feedback, delete confirmations, and selected
  items. `PricingSimulator` owns its run state.
- **No external state library** is used or required.

## 7. Persistence

- Storage key: `foresight.workspace-data`.
- Current schema version and migration status: see `IMPLEMENTATION_STATUS.md`.
  The version constant is defined in `src/data/persistence/localDataPersistence.js`.
- Stored shape: `{ schemaVersion, savedAt, businesses, products, salesRecords, scenarios }`.
- Seed/demo records are injected at runtime and never persisted.
- User records are validated on load. Invalid ownership or integrity locks writes.
- v1 → v2 migration is pure and lazy in `src/data/persistence/migrations.js`:
  - v1 receives `scenarios: []`;
  - no storage write occurs during load;
  - v2 is written on the next successful mutation;
  - future versions remain incompatible and their raw payload is preserved.
- Scenario records are deep-frozen on creation/load (`cloneAndFreezeScenarioRun`,
  `deepFreeze`).
- Scenario creation uses write-before-swap persistence. Other single mutations
  swap memory first and surface a persistence banner if the write fails.

## 8. Routing

| Route | Page | Status |
|---|---|---|
| `/` | `LandingPage` | Implemented |
| `/dashboard` | `DashboardPage` | Implemented; demo dataset |
| `/businesses` | `BusinessesPage` | Implemented |
| `/business/:businessId` | `BusinessOverviewPage` | Implemented |
| `/business/:businessId/products` | `ProductsPage` | Implemented |
| `/business/:businessId/sales` | `SalesPage` | Implemented |
| `/business/:businessId/imports` | `ImportsPage` | Implemented |
| `/business/:businessId/scenarios` | `WorkspacePlaceholderPage` | Placeholder |
| `/business/:businessId/settings` | `WorkspacePlaceholderPage` | Placeholder |
| Unknown workspace/root paths | `NotFoundPage` / `BusinessNotFoundPage` | Implemented |

Route parsing lives in `src/features/workspace/workspaceRoutes.js`. Business
switching preserves products, sales, scenarios, and settings sections and falls
back to overview otherwise.

## 9. Dependency direction and known coupling

### Intended direction

```text
pages → features → domain
              └──→ data → domain
features → i18n, utils
pages/features → shared Components
```

### Current coupling to be aware of

- `src/domain/entities/scenarioRun.js` imports engine identity and result
  consistency validation from `src/engines/pricingConstantElasticity/engine.js`,
  which imports `src/features/simulation/domain/simulatePriceChange.js`. This is a
  layer inversion: domain → engine → feature.
- `src/features/imports/analyzeImport.js` imports `buildProductEntity` and
  `buildSalesRecordEntity` from `src/features/management/entityFactory.js`.
- `src/Components/layout/DataStatusBanner.jsx` imports management form helpers and
  the workspace hook; `Sidebar`/`TopBar` import workspace modules. Treat
  `src/Components/layout` as application chrome rather than a generic UI kit.
- `DEFAULT_PRICE_ELASTICITY` lives in `src/data/reference/coffeeBenchmark.js` and is
  imported by simulation domain modules and UI. It is a model assumption stored in
  a demo reference file.
- The engine contract is used for validation and ScenarioRun identity, but the
  production simulator executes through `simulatePriceChange` directly rather than
  `runSimulationEngine`.

Do not extend these inversions in new code. The pricing-domain extraction is a
proposed workstream, not implemented architecture. If approved, move pure pricing
logic and model constants to a neutral lower-layer module and update all importers
together. The target module path and whether production execution should use
`runSimulationEngine` remain undecided.

## 10. Where to implement new functionality

- **New pure business rule:** `src/domain/` or the relevant
  `src/features/<feature>/domain/`.
- **New persisted collection or mutation:** `src/data/persistence/`,
  `src/data/repositories/`, and `src/data/store/`; add a schema migration if the
  stored shape changes.
- **New feature UI:** `src/features/<feature>/components/`, composed from a page in
  `src/pages/` and a route in `src/App.jsx`.
- **New user-visible text:** `src/i18n/translations/en.js` and `ar.js`.
- **New display formatting:** `src/utils/`.
- **New tests:** `tests/`, using `node:test`; route rendering tests use Vite SSR in
  `tests/routing.test.js`.
