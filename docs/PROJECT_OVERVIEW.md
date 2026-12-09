# FORESIGHT — Project Overview

> For implementation details and module responsibilities, see
> [ARCHITECTURE.md](./ARCHITECTURE.md). For current feature status, see
> [FEATURES.md](./FEATURES.md).

## 1. The problem

Independent retailers make high-impact decisions — starting with pricing —
without a structured way to estimate the consequences before acting. They may
have sales records, product costs, and a sense of their market, but they rarely
have a repeatable environment for testing “what if?” decisions.

FORESIGHT provides a local, low-risk workspace for evaluating business decisions
against the owner's own data. Every estimate is presented with its assumptions
and limitations. Estimates are conditional scenarios, not predictions.

## 2. Target users

- Independent retailers and small-business owners.
- Arabic-speaking and English-speaking markets.
- Users who work in a single browser and do not want an account, server, or data
  upload.
- Users who need a clear explanation of what the model does and does not include.

## 3. Core concepts

| Concept | Meaning |
|---|---|
| **Business workspace** | One business's scoped products, sales records, and scenarios. The app always operates inside one active business. |
| **Demo business** | Seeded, immutable demonstration data used for exploration. Demo businesses are read-only. |
| **User business** | A business created in the browser. Its products/sales are user-owned and persisted locally. |
| **Product** | A business-scoped catalog item with price, unit cost, optional suggested price, and optional price elasticity. |
| **Sales record** | Units sold for one product over a period, with optional returns and revenue metadata. |
| **Monthly baseline** | Estimated monthly demand used as the simulation's quantity input. It is derived from duration-weighted sales history or entered manually. |
| **Pricing simulation** | A conditional estimate of demand, revenue, cost, profit, and margin at a proposed price. |
| **Scenario** | The generic scenario entity. It is defined and validated but unused in production. |
| **ScenarioRun** | A saved historical snapshot of a simulation. The persistence foundation exists; there is no save/list/compare UI yet. |

## 4. Main user workflows

### Explore the product

- `/` — public landing page.
- `/dashboard` — demo dashboard using seeded demonstration data. This is not a
  user-business analytics view.

### Create and manage a business

- `/businesses` — create, edit, and delete user-owned businesses.
- `/business/:businessId` — business overview with summary counts.
- Demo businesses can be viewed but not edited.

### Manage products and sales

- `/business/:businessId/products` — create, edit, delete products.
- `/business/:businessId/sales` — create, edit, delete sales records.
- Products and sales are strictly scoped to the active business.

### Import data

- `/business/:businessId/imports` — parse CSV/XLSX, map columns, validate rows,
  preview, choose duplicate handling, and commit atomically.
- `.xls` files are not supported; use `.csv` or `.xlsx`.
- Imported records are currently stamped as `manual` source.

### Simulate a price

1. Open a product on the business Products page.
2. Choose **Simulate price**.
3. Review the baseline source, confidence, warnings, and elasticity source.
4. Enter a proposed price and run the simulation explicitly.
5. Compare current and proposed metrics, assumptions, and limitations.
6. If the automatic baseline is unavailable or zero, enter a manual monthly
   baseline. Manual values are session-only.

The dashboard also contains a demonstration simulator, but it uses the seed
dataset and raw summed units rather than the business Products-page baseline.

### Save and compare scenarios

**Not implemented yet.** The `/business/:businessId/scenarios` route is a
placeholder. The domain/repository/store foundation for `ScenarioRun` exists and
is tested, but no user-facing save, list, detail, or comparison workflow exists.

## 5. Current scope

> Current phase status, test counts, build sizes, and schema version are maintained in
> [`IMPLEMENTATION_STATUS.md`](../IMPLEMENTATION_STATUS.md).

### Implemented

- Landing page and demo dashboard.
- Multi-business workspaces and business switching.
- Business/product/sales CRUD with validation and deletion safeguards.
- CSV/XLSX import pipeline.
- Pricing simulation for business products.
- Duration-weighted baselines, confidence, warnings, and manual fallback.
- Explicit run, stale-result protection, and result consistency validation.
- English/Arabic localization and RTL.
- Local persistence with a versioned schema and lazy migration; current version in
  [`IMPLEMENTATION_STATUS.md`](../IMPLEMENTATION_STATUS.md).
- ScenarioRun persistence foundation.

### Placeholder

- `/business/:businessId/scenarios` — “Saved scenarios are coming later.”
- `/business/:businessId/settings` — “Business settings are coming later.”

### Not implemented

- Scenario save/list/detail/compare UI.
- New Product Pricing Advisor (planned workstream B).
- Pricing-domain extraction (planned internal workstream A; no user-facing change).
- User-business trend analytics.
- Contribution profit, overhead allocation, taxes, and shipping in the pricing
  model.
- Competitor, loyalty, seasonality, market-condition, and inventory modeling.
- Additional decision engines (inventory, marketing, staffing, expansion,
  financial).
- Backend, authentication, cloud persistence, multi-user sync, export/backup.

## 6. Important limitations

- The estimator uses a constant-elasticity demand model. Elasticity is a user
  assumption unless supported by the owner's data.
- Baseline confidence does not itself change the calculation; it informs the user.
- Returns are stored but not deducted from baseline demand.
- The dashboard uses raw summed units and is demonstration-oriented; the business
  Products-page simulator uses the duration-weighted baseline.
- Pricing is product-level gross profit using `unitCost`; it excludes overhead,
  taxes, shipping, and other operating expenses.
- Local data is per browser origin. Preview and production data do not mix.
- Persisted data uses the current versioned workspace schema (see
  [`IMPLEMENTATION_STATUS.md`](../IMPLEMENTATION_STATUS.md)). Older app versions
  cannot read newer data; data is preserved but writes lock as incompatible.
- Reset is destructive. There is no export/backup.

## 7. Future direction (not implemented)

These are possible directions, not commitments or completed work:

- Complete the scenario workflow: save, list, reopen, compare, rename, delete.
- Extract the pricing domain into a neutral lower-layer module as an internal
  refactor. The target module path and production engine-execution policy remain
  undecided.
- Add a structured New Product Pricing Advisor using cost, markup, target margin,
  overhead allocation, competitor context, and positioning — without inventing
  demand forecasts. The proposed first iteration uses session-only inputs pending
  implementation approval.
- Add a user-business analytics view using the same baseline definitions as the
  simulator.
- Introduce contribution-profit and overhead-aware financial models.
- Add additional decision engines behind the existing simulation contract.
- Consider backend/cloud persistence only if a concrete multi-device or
  collaboration requirement justifies it.
