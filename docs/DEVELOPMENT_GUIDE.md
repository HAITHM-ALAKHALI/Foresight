# FORESIGHT — Development Guide

> System structure: [ARCHITECTURE.md](./ARCHITECTURE.md). Feature status:
> [FEATURES.md](./FEATURES.md).

## 1. Prerequisites

- Node.js `^20.19.0` or `>=22.12.0` (the Vite 8 engine requirement).
- npm.
- A modern browser with `localStorage` for persistent workspaces.

No backend, database, account, or environment variables are required by the
current application source.

## 2. Local setup

```sh
npm install
npm run dev
```

Vite prints the local URL, normally `http://localhost:5173`.

There are no `.env` files or `import.meta.env`/`process.env` reads in the
application source. Do not add secrets or environment configuration for current
features.

## 3. Scripts

| Command | Meaning |
|---|---|
| `npm run dev` | Start Vite in development mode. |
| `npm test` | Run all `node:test` files. |
| `npm run lint` | Run ESLint over the repository. |
| `npm run build` | Run `tsc -b` and build to `dist/`. |
| `npm run preview` | Preview the production build locally. |

Useful focused test commands:

```sh
node --test tests/scenarios.test.js
node --test tests/businessProductSimulation.test.js
node --test tests/simulationSelection.test.js
node --test tests/imports.test.js
```

## 4. Coding conventions

### Language and modules

- Application code is ESM JavaScript and JSX (`.js`, `.jsx`).
- TypeScript configuration exists for the build. Two unused template files
  (`src/App.tsx`, `src/main.tsx`) and `src/App.css` remain; the real entry point is
  `src/main.jsx`.
- Keep files framework-free where they contain business rules. Domain logic and
  calculation modules must not import React.

### Domain and validation

- Entities and validation primitives live in `src/domain/`.
- Add structural validation beside the entity, using shared helpers in
  `src/domain/validation.js`.
- Keep financial calculations pure and independently testable.
- Do not duplicate the pricing formula. The source of truth is
  `src/features/simulation/domain/simulatePriceChange.js`
  (`simulatePriceChange`, `calculateScenarioMetrics`, `buildMetricComparison`).
- Do not modify the formula for display or UI reasons.

### State and persistence

- Read data through `useWorkspace()` or the repository.
- Mutate only through `store.actions` (`src/data/store/createWorkspaceStore.js`).
- Do not call `localStorage` directly outside
  `src/data/persistence/localDataPersistence.js`.
- Do not import the seed-only `dataRepository` or `businessRegistry` into live UI
  code. The workspace store is the live source of truth.
- Preserve business isolation: every business record must be queried through
  `getByBusinessId` and validated for ownership.
- Demo businesses are read-only. User-created businesses are the only writable
  workspaces.
- If you change the persisted shape, bump `WORKSPACE_DATA_SCHEMA_VERSION`, add a
  pure migration, and test v1 → current. Do not write during migration load.

### Localization and RTL

- Every user-visible string needs both `src/i18n/translations/en.js` and
  `ar.js` entries. The dictionaries must keep the same key structure.
- Use `useLanguage()` and `t(...)`; do not hardcode display strings in components.
- Arabic renders RTL. Keep numeric and formula segments isolated with `bdi` /
  `dir="ltr"` where mixed-direction text could reorder.
- Format numbers and currency only at presentation time.

### Styling

- Styling is hand-written in `src/index.css` with BEM-ish class names.
- Tailwind, MUI, Radix, and the other declared UI packages are not active. Do not
  assume they are available.
- Reuse existing management panels, form controls, page shell, empty states, and
  inline confirmation patterns before adding new visual systems.

### Tests

- Tests use `node:test` and `node:assert`.
- Domain and calculation tests should not require React.
- Route rendering uses Vite SSR in `tests/routing.test.js`.
- Add tests for business rules, schema migration, isolation, and persistence
  before adding UI behavior.
- Do not weaken assertions to make a failing test pass.

## 5. Adding or modifying a feature

1. **Define the business rule** in `src/domain/` or
   `src/features/<feature>/domain/`.
2. **Add tests** for valid, invalid, boundary, and persistence/isolation cases.
3. **Add persistence only if required.** Update the schema, migration, repository,
   and store together.
4. **Build the feature UI** under `src/features/<feature>/components/`.
5. **Compose a page** in `src/pages/` and add the route in `src/App.jsx` if needed.
6. **Add EN/AR strings** and verify RTL.
7. **Run the complete verification checklist** below.

### Scenario-specific guidance

The ScenarioRun domain, repository, store actions, workspace schema migration, and
result-consistency validation exist. There is **no scenario save/list/detail/
compare UI yet**, and `/business/:businessId/scenarios` is still a placeholder.
When implementing that workflow:

- Use the existing `createScenario`, `updateScenarioMetadata`, and
  `removeScenario` actions.
- Pass the active `businessId` to metadata/deletion actions.
- Reuse `ScenarioRun` snapshots; never recalculate a saved scenario from current
  product data.
- Keep scenario history immutable when only metadata changes.
- Use scoped `scenarios` from `useWorkspace()`, not `allScenarios`, for display.
- Add EN/AR and mobile/RTL tests.
- The current workspace schema already includes scenarios (see
  `IMPLEMENTATION_STATUS.md`). No schema bump is needed for a UI that consumes
  existing `ScenarioRun` fields; add a migration only for new persisted fields.

### Pricing domain extraction — planned workstream A (not implemented)

This is a proposed internal refactor, not current architecture. If approved:

- Extract pure pricing calculation, model constants, and result-consistency
  validation into a neutral lower-layer module.
- Preserve the existing formula, input/output contract, metric names, and
  ScenarioRun validation behavior.
- Keep compatibility re-exports while consumers are migrated.
- Do not change simulator behavior or pricing semantics as part of the move.
- The target module path and whether live simulations should execute through
  `runSimulationEngine` remain undecided.

### New Product Pricing Advisor — planned workstream B (not implemented)

There is no advisor yet. If approved:

- Keep it separate from the constant-elasticity simulator.
- Do not invent demand forecasts without sales history.
- Treat cost, markup, margin, overhead allocation, competitor context, and
  positioning as explicit user inputs or clearly labeled derived values.
- Proposed first iteration: session-only inputs with no product-schema or
  persistence change, pending implementation approval.
- Add pure calculation tests before UI integration.

## 6. Verification checklist

Run before submitting changes:

```sh
npm test
npm run lint
npm run build
git diff --check
```

Then verify manually in a browser when UI or persistence changes:

- Normal, invalid, stale, and extreme simulation inputs.
- EN and AR layouts, including RTL and mobile widths.
- Direct loading of deep links.
- Business switching and business isolation.
- Scenario persistence/migration with a representative v1 payload, if relevant.
- No console errors and no failed asset requests.

Current test counts, build sizes, and verification results are maintained in
[`IMPLEMENTATION_STATUS.md`](../IMPLEMENTATION_STATUS.md). Do not duplicate those
changing metrics in this guide.

## 7. Storage and migration cautions

- `localStorage` is per origin. Preview and production do not share data.
- The current workspace schema is forward-only for practical purposes: older app
  versions cannot read newer data and will lock writes as incompatible while
  preserving the raw data. See `IMPLEMENTATION_STATUS.md` for the current version.
- Migration is lazy: v1 remains on disk until the next successful mutation.
- Corrupt or incompatible storage locks all writes; recovery is a destructive
  reset. There is no export/backup.
- Do not test schema changes against real user data without a backup.
- Scenario creation is write-before-swap. Other single mutations swap memory first
  and surface a persistence banner if storage fails.

## 8. Deployment notes

- `vercel.json` rewrites unknown paths to `index.html` for SPA routing.
- The production build output is `dist/`.
- Verify deep links and `/assets/*` on the preview; a catch-all rewrite must not
  interfere with static assets.
- Do not deploy manually as part of normal development. Use the team's approved
  Git/Vercel workflow.

## 9. Common pitfalls

- Using the seed-only repository or business registry in live UI, hiding user data.
- Using `toDashboardProducts` for business simulation instead of the workbench.
- Summing raw `unitsSold` when a duration-weighted baseline is required.
- Changing pricing math in a component or duplicating formulas.
- Adding translations to only one dictionary.
- Mixing numeric and Arabic text without directional isolation.
- Changing the persisted schema without a migration.
- Treating demo data as user-owned data.
- Assuming scenario saving, comparison, or advisor features already exist.
