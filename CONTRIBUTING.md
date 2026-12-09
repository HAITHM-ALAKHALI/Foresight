# Contributing to FORESIGHT

## 1. Development Philosophy

FORESIGHT is a local-first, bilingual business decision-support application built as a modular monolith.

Our priorities:
- Keep the architecture simple and maintainable.
- Prefer small, focused changes.
- Avoid unnecessary dependencies and abstractions.
- Preserve existing business rules and data integrity.
- Never invent business data or demand forecasts.

## 2. Branching Strategy

- `main`: stable integration branch.
- `feat/<feature-name>`: new features.
- `fix/<issue-name>`: bug fixes.
- `docs/<change-name>`: documentation changes.

Never commit directly to `main`.

## 3. Before Starting Work

1. Pull the latest `main`.
2. Read the relevant feature documentation, current phase status in
   [`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md), and the architecture
   and decisions in [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) and
   [`docs/DECISIONS.md`](./docs/DECISIONS.md).
3. Inspect the existing implementation.
4. Identify the files your task will modify.
5. Coordinate changes to shared files with the other developer.

## 4. Development Rules

- Keep domain logic independent of React.
- Keep pricing calculations in their designated domain module.
- Use `useWorkspace()` and workspace store actions for business data.
- Preserve active-business isolation.
- Add EN and AR translations for every user-facing string.
- Preserve Arabic RTL behavior.
- Do not change pricing formulas without reviewing their tests and documenting the decision.
- Do not introduce a backend or state-management library without an agreed architectural decision.

## 5. Parallel Development

Each developer owns a clearly defined feature or task.

Before starting:
- Agree on task scope.
- Agree on shared interfaces and data contracts.
- Identify overlapping files.
- Avoid simultaneous edits to shared files.

If a shared interface needs to change, coordinate before implementation.

## 6. Testing and Verification

Before opening a pull request, run:

```bash
npm test
npm run lint
npm run build
git diff --check
```

Add or update focused tests for behavior changes. Current verification metrics are
maintained in [`IMPLEMENTATION_STATUS.md`](./IMPLEMENTATION_STATUS.md).

## 7. Pull Request Rules

Every pull request should include:
- Purpose of the change.
- What was implemented.
- Files or modules affected.
- Tests performed and results.
- Screenshots for meaningful UI changes.
- Known limitations.

The other developer reviews the change before merging.

## 8. Architecture Decisions

Record significant architectural decisions in `docs/DECISIONS.md`.

Do not silently introduce new architectural patterns.

## 9. Data Safety

- Do not change persistence schemas without an approved migration plan.
- Preserve existing user data.
- Do not bypass repository and workspace boundaries.
- Never claim that data is saved if persistence failed.

## 10. Team Principle

Understand first, implement second, verify third, review fourth.

Both developers share responsibility for code quality and product correctness.
