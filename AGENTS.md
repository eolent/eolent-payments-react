# AGENTS.md

Guidance for AI coding agents (and humans) working in this repository.

## What this repository is

The React implementation of the **Payments** add-on module of Eolent (hub [ADR 0013](https://github.com/eolent/eolent/blob/main/docs/adr/0013-add-on-modules.md)): one npm package, `@eolent/payments`. The specification is the hub's `docs/prd/payments.md`; the backend is [eolent-payments-dotnet](https://github.com/eolent/eolent-payments-dotnet). The kit the screens are built on (`@eolent/api-client`, `core`, `shell`, `ui`) is [eolent-react](https://github.com/eolent/eolent-react). The package has no dependency on `@eolent/parties`: the company screen takes its section through the extension point of that package, by shape.

## Layout

```
packages/payments/        the package
  openapi/                    the copy of the backend's golden OpenAPI description
  src/generated/              generated from it, never edited
scripts/                      build, pack check, consumer test, licence scan, release gate, API refresh
tests/                        repository-level tests
```

## Rules

1. TypeScript strict. No `any`, `@ts-ignore` or eslint-disable to make a check pass.
2. Package versions are exact, `pnpm-lock.yaml` is committed. The kit is a peer dependency.
3. A new runtime dependency must be permissive (ADR 0005).
4. The README of the package is its API reference: every export has a bullet (`tests/readme-coverage.test.ts`).
5. A change to the package has an entry under `Unreleased` in its `CHANGELOG.md`.
6. The screens draw only with `@eolent/ui` and `@eolent/shell`: no class, style or styling import.
7. Sign off every commit (`git commit -s`).
8. Public repository: no secrets, personal data, private names or machine paths; sample data is invented.
9. Before you build a new feature, check the hub's [list of planned commercial add-ons](https://github.com/eolent/eolent/blob/main/docs/free-and-commercial.md#planned-commercial-add-ons). A feature on it is not added to the open-source repositories; tell the person you work for instead (hub [ADR 0028](https://github.com/eolent/eolent/blob/main/docs/adr/0028-commercial-features-and-contributions.md)).

## Checks before proposing a change

```bash
pnpm install && pnpm check && pnpm scan:licences && pnpm check:packages && pnpm check:consumer
```

CI runs the same on every pull request. Releases: [`docs/releasing.md`](docs/releasing.md). ReviewBot rules: [`.reviewbot.yaml`](.reviewbot.yaml).
