# @eolent/payments

## Unreleased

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
