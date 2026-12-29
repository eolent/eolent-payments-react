# @eolent/payments

## Unreleased

## 0.2.0-alpha.20

**Upgrade from `0.2.0-alpha.19`:** raise `@eolent/payments` to `0.2.0-alpha.20`, and use it with the backend `Eolent.Payments` `0.2.0-alpha.20`. The peer range of `@eolent/shell` is unchanged (`>=0.2.0-alpha.16 <0.3.0`). Built on the kit `0.2.0-alpha.20`.

- Released with every kernel release at the kernel's version (hub ADR 0024); the package itself did not change.

## 0.2.0-alpha.19

**Upgrade from `0.2.0-alpha.18`:** raise `@eolent/payments` to `0.2.0-alpha.19`, and use it with the backend `Eolent.Payments` `0.2.0-alpha.19`. The peer range of `@eolent/shell` is unchanged (`>=0.2.0-alpha.16 <0.3.0`). Built on the kit `0.2.0-alpha.19`.

- Released with every kernel release at the kernel's version (hub ADR 0024); the package itself did not change.

## 0.2.0-alpha.18

**Upgrade from `0.2.0-alpha.17`:** raise `@eolent/payments` to `0.2.0-alpha.18`, and use it with the backend `Eolent.Payments` `0.2.0-alpha.18`. The peer range of `@eolent/shell` is now `>=0.2.0-alpha.16 <0.3.0` (see Changed below). Built on the kit `0.2.0-alpha.18`.

### Added

- The screens in German, Spanish, French, Italian, Brazilian Portuguese, Polish, Dutch, Slovak, Japanese and Simplified Chinese: lazy files exported as `paymentsLanguages`, machine drafts that are unreviewed. Register `{ ...paymentsMessages, ...paymentsLanguages }` and the catalog loads a language when the person chooses it.

### Changed

- **Breaking:** the peer range of `@eolent/shell` is now `>=0.2.0-alpha.16 <0.3.0`: the first release with the language picker and lazy languages. **Breaking for applications on the kit `0.2.0-alpha.13` to `0.2.0-alpha.15`:** raise the kit to `0.2.0-alpha.16` or later first (this version needs it to install).

## 0.2.0-alpha.17

**Upgrade from `0.2.0-alpha.15`:** raise `@eolent/payments` to `0.2.0-alpha.17`, and use it with the backend `Eolent.Payments` `0.2.0-alpha.17`. The kit range is unchanged (`>=0.2.0-alpha.14 <0.3.0`). Nothing in the module itself changed.

### Changed

- **Raised to the kit's `0.2.0-alpha.17`** (`@eolent/api-client`, `@eolent/core`, `@eolent/shell`, `@eolent/ui`), one version for all of Eolent (hub ADR 0024). The screens, and the description they are generated from (the golden file of `Eolent.Payments`, unchanged), did not change.

## 0.2.0-alpha.15

Released with `Eolent.Payments` `0.2.0-alpha.15` (eolent-payments-dotnet). **Upgrade from `0.2.0-alpha.14`:** raise `@eolent/payments` to `0.2.0-alpha.15`, and use it with the backend `Eolent.Payments` `0.2.0-alpha.15`. The kit range is unchanged (`>=0.2.0-alpha.14 <0.3.0`). Nothing in the module itself changed between `0.2.0-alpha.14` and this version.

### Changed

- **Built and tested against the kit `0.2.0-alpha.15`** (`@eolent/api-client`, `@eolent/core`, `@eolent/shell`, `@eolent/ui`), one version for all of Eolent (hub ADR 0024). The screens, and the description they are generated from (the golden file of `Eolent.Payments` `0.2.0-alpha.15`, unchanged), did not change.

## 0.2.0-alpha.14

Released with `Eolent.Payments` `0.2.0-alpha.14` (eolent-payments-dotnet). **Upgrade from `0.2.0-alpha.13`:** raise `@eolent/payments` to `0.2.0-alpha.14`, and use it with the backend `Eolent.Payments` `0.2.0-alpha.14`. The kit range is unchanged (`>=0.2.0-alpha.13 <0.3.0`). Nothing in the module itself changed between `0.2.0-alpha.13` and this version.

### Changed

- **Built and tested against the kit `0.2.0-alpha.14`** (`@eolent/api-client`, `@eolent/core`, `@eolent/shell`, `@eolent/ui`), one version for all of Eolent (hub ADR 0024). The screens, and the description they are generated from (the golden file of `Eolent.Payments` `0.2.0-alpha.14`, unchanged), did not change.

## 0.2.0-alpha.13

Released with `Eolent.Payments` `0.2.0-alpha.13` (eolent-payments-dotnet). **Upgrade note:** it needs the kit (`@eolent/api-client`, `core`, `shell`, `ui`) `0.2.0-alpha.13` or later in the `0.2` minor, and the backend module `0.2.0-alpha.13`. Versions alpha.10 to alpha.12 of this package were never released. The typed client is generated from the golden description of eolent-payments-dotnet at `0.2.0-alpha.13`.

### Changed

- **The generated client types the fields of `GET /api/v1/payments/{paymentId}` as present** (the description lists them as `required`, eolent-payments-dotnet/Unreleased fix): `id`, `amount` and the rest of a payment record are no longer possibly absent. Only types change, the answers are the same.

### Added

- **The screens** (PRD H3 and A1): the payments (`PaymentsPage`: the list with its filters and the open record with its refunds and reversal, the form that records a payment, the refund and the reversal), the balances of the invoices (`BalancesPage`), the frontend module `paymentsModule` (routes, menu under _sales_, the permission `Payments.Payments.Read`; the buttons check `Record`, `Refund` and `Reverse`) and the texts `paymentsMessages` in English and Czech. The channel is asked in words (_paid on the spot_, _paid remotely_, _collected by the post_) for every method with no usual answer. The seller and the invoice of a new payment are entered as ids.
- Register the module as the README says: `registry.register(paymentsModule())`, `catalog.register("payments", paymentsMessages)`, and a `PaymentsClientProvider` around the shell.

## 0.2.0-alpha.9

First release of the package. It is released with `Eolent.Payments` `0.2.0-alpha.9` (eolent-payments-dotnet) and needs the kit (`@eolent/api-client`, `core`, `shell`, `ui`) `0.2.0-alpha.9` or later in the `0.2` minor. **The screens are not in this version** (PRD H3): the package holds the typed client only.

### Added

- The package, with the typed client of the backend module (`createPaymentsClient`), generated from the golden OpenAPI description of eolent-payments-dotnet at its release `0.2.0-alpha.9`: recording a payment, refunds, reversals, the list and the reading of records and of balances.
