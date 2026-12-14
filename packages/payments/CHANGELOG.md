# @eolent/payments

## Unreleased

## 0.2.0-alpha.9

First release of the package. It is released with `Eolent.Payments` `0.2.0-alpha.9` (eolent-payments-dotnet) and needs the kit (`@eolent/api-client`, `core`, `shell`, `ui`) `0.2.0-alpha.9` or later in the `0.2` minor. **The screens are not in this version** (PRD H3): the package holds the typed client only.

### Added

- The package, with the typed client of the backend module (`createPaymentsClient`), generated from the golden OpenAPI description of eolent-payments-dotnet at its release `0.2.0-alpha.9`: recording a payment, refunds, reversals, the list and the reading of records and of balances.
