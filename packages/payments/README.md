# @eolent/payments

The screens of the Payments module of [Eolent](https://github.com/eolent/eolent): the payments received against invoices of Invoicing, their refunds and reversals, and the balance of each invoice. An add-on module, released together with the .NET module [eolent-payments-dotnet](https://github.com/eolent/eolent-payments-dotnet) and with the same version.

Under construction: this version has the typed client of the backend; the screens follow.

## API

### `@eolent/payments`

- `createPaymentsClient` (function): Creates the client of a backend with the Payments module; the options are those of `createClient` of `@eolent/api-client`.
- `PaymentsClient` (type): The client of a backend with the Payments module.
- `PaymentsComponents` (type): The schemas of the module's OpenAPI description.
- `PaymentsFilterableProperties` (type): The properties each list operation can be filtered by.
- `PaymentsSortableProperties` (type): The properties each list operation can be sorted by.
- `PaymentsOperations` (type): The operations of the description.
- `PaymentsPaths` (type): The paths of the description.
- `MissingClientError` (class): Thrown when a screen of the module is used without its client.
- `PaymentsClientProvider` (function): Gives the screens of the module the client of the backend.
- `useClient` (function): The client of the nearest provider.

Source and documentation: https://github.com/eolent/eolent-payments-react. Licence: Apache-2.0.
