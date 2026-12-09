# FORESIGHT — Business Decision Support Platform

FORESIGHT helps independent retailers evaluate business decisions against their
own business data before applying them in the real world. The first implemented
decision tool is **constant-elasticity pricing simulation**.

FORESIGHT is a local-first React single-page application. It has no backend, no
account system, and no business-data upload. User-created records are stored in
the browser's `localStorage`.

## Current capabilities

- Public, bilingual landing page at `/`.
- Demo dashboard at `/dashboard` using seeded demonstration data.
- Multiple business workspaces with strict business-scoped data.
- Business, product, and sales-record management for user-created businesses.
- CSV and XLSX product/sales import with mapping, preview, validation, duplicate
  handling, and atomic commit.
- Business-scoped pricing simulation from the business Products page.
- Duration-weighted monthly sales baselines with confidence and warnings.
- Manual monthly baseline when automatic demand cannot be derived.
- Explicit simulation runs with stale-result detection.
- English/Arabic localization with RTL support.
- Versioned local persistence with lazy schema migration.
- **ScenarioRun persistence foundation** (domain, repository, store, and
  validation only).

**Not available yet:** saving, listing, reopening, or comparing scenarios in the
UI; a new-product pricing advisor; user-business trend analytics; additional
decision engines. The `/business/:businessId/scenarios` route is still a
placeholder.

Pricing-domain extraction and the New Product Pricing Advisor are planned
workstreams, not implemented features. See
[`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md) for current phase status
and [docs/FEATURES.md](./docs/FEATURES.md) for the complete status table.

## Technology stack

| Concern | Technology |
|---|---|
| UI | React 19, JSX |
| Routing | React Router 7 |
| Build | Vite 8, TypeScript build config (`tsc -b`) |
| Styling | Hand-written CSS in `src/index.css` |
| Persistence | `window.localStorage` |
| Tests | Node.js built-in test runner (`node --test`) |
| Linting | ESLint 9 |
| Icons | `lucide-react` |
| CSV parsing | `papaparse` |
| XLSX parsing | `read-excel-file` |

`package.json` also declares many unused packages (UI kits, Supabase, Hono,
Tailwind, TanStack Query, and others). They are **not part of the active
architecture** and are not imported by the application.

## Requirements

- Node.js `^20.19.0` or `>=22.12.0` (required by Vite 8).
- npm.
- A modern browser with `localStorage` for persistent data.

## Installation and local development

```sh
npm install
npm run dev
```

Vite prints the local development URL, normally `http://localhost:5173`.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm test` | Run the complete `node:test` suite. |
| `npm run lint` | Run ESLint. |
| `npm run build` | Run `tsc -b` and produce the production build in `dist/`. |
| `npm run preview` | Serve the production build locally. |

Current test counts, build sizes, and verification results are maintained in
[`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md). Do not duplicate those
changing metrics here.

## Project structure

```text
src/
  App.jsx                 Route composition
  main.jsx                Provider stack and entry point
  domain/                 Entities, validation, constants
  engines/                Simulation contract and pricing engine adapter
  data/                   Persistence, repositories, store, seeds, adapters
  features/
    workspace/            Active-business resolution and workspace context
    management/           CRUD forms, entity factories, feedback
    dashboard/            Demo dashboard metrics and components
    simulation/           Pricing simulation, baselines, run state
    imports/              CSV/XLSX parsing, mapping, analysis, commit
  pages/                  Route-level pages
  Components/             Shared presentation and app chrome
  i18n/                   EN/AR dictionaries and language provider
  utils/                  Display formatting helpers
tests/                    Node test suite
docs/                     Developer documentation
```

## Data and storage

- Storage key: `foresight.workspace-data`.
- Current schema version and migration status: see
  [`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md).
- Seed/demo businesses and their products/sales are injected at runtime and are
  never persisted.
- User-created businesses, products, sales records, and ScenarioRun records are
  supported by the local persistence layer.
- Corrupt or future-version storage locks writes until an explicit reset.
- ScenarioRun records are not yet created by the UI; scenario save/list/detail/
  compare remains unimplemented.

Preview and production deployments are different browser origins, so their
`localStorage` data is isolated.

## Documentation

- [Project Overview](./docs/PROJECT_OVERVIEW.md) — problem, users, concepts,
  workflows, scope.
- [Architecture](./docs/ARCHITECTURE.md) — layers, data flows, persistence,
  routing, dependency direction.
- [Development Guide](./docs/DEVELOPMENT_GUIDE.md) — setup, conventions, adding
  features, verification.
- [Features](./docs/FEATURES.md) — implemented, partial, placeholder, and planned
  capabilities.
- [Decisions](./docs/DECISIONS.md) — significant existing technical decisions and
  their consequences.
- [Implementation Status](./IMPLEMENTATION_STATUS.md) — canonical current metrics,
  phase history, roadmap, and planned workstreams.
- [Project Context](./PROJECT_CONTEXT.md) — long-form domain, data, and simulation
  reference.
- [Contributing](./CONTRIBUTING.md) — branching, parallel development, review,
  testing, and data-safety rules.

## Deployment

`vercel.json` contains a single-page-application rewrite to `index.html`. The
Vite build output is `dist/`. No manual deployment procedure is documented in
this repository; use the team's normal Vercel/Git workflow.

## Status

FORESIGHT is a working pricing decision-support prototype for a single browser
user. It is not a production accounting, inventory, or multi-user platform.
