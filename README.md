# FORESIGHT — Retail Dashboard & Pricing Scenario Simulator

A responsive retail decision-support dashboard and constant-elasticity pricing simulation workbench for a fictional independent store (`Northstar Supply`), plus the `Coffee (1,000 → 1,200 YER)` reference benchmark scenario. All product and financial figures are demonstration data only.

## Features

- **Store Overview & Catalog**: Displays baseline store revenue, unit sales, estimated gross profit, and product catalog records with inspection modals.
- **Pricing Scenario Simulator**:
  - Select any catalog product or load the Coffee (`1,000 YER → 1,200 YER`, `E = -1.2`) reference benchmark.
  - Enter a proposed selling price (`P1`) or use quick percentage adjustment presets.
  - Dynamically calculates estimated demand (`Q1 = Q0 × (P1 / P0)^E`), revenue, total cost, gross profit, and profit margin while preserving full intermediate decimal precision.
  - Side-by-side comparison table, directional change indicators, visual comparison bars, and explicit model assumptions and limitations.

## Run locally

```sh
npm install
npm run dev
```

## Checks

```sh
npm run build
npm run lint
npm test
```
