# @eolent/payments

The screens of the Payments module of [Eolent](https://github.com/eolent/eolent): the payments received against invoices of Invoicing, their refunds and reversals, and the balance of each invoice. An add-on module, released together with the .NET module [eolent-payments-dotnet](https://github.com/eolent/eolent-payments-dotnet) and with the same version.

## What the screens do

- **Payments** (`/payments`, `/payments/:id`): the records of money received and given back, newest first, filtered by seller, invoice, kind, method, channel and a range of `paidAt` (the sort, the filters and the open record are in the address). The open record shows its fields, its refunds and its reversal, and offers **Refund** and **Reverse** to a person who may. **Record a payment** opens the form of PRD R1 to R4: the channel is asked in words (_paid on the spot_, _paid remotely_, _collected by the post_) for every method with no usual answer (PRD H3); one `Idempotency-Key` serves every retry of one recording.
- **Invoice balances** (`/payment-balances`): the grand total, what was paid, what is outstanding and the state of each invoice that has a record.
- Permissions are those of the backend manifest: `Payments.Payments.Read` shows the screens, `Record`, `Refund` and `Reverse` show the buttons.

Known limits of this version: the seller and the invoice of a new payment are entered as ids (the picker of a seller or an invoice needs the client of Invoicing, which this package does not depend on); the channel is optional for `cash` and `bankTransfer`, the methods the module declares a default for, and the backend says on the field when a tenant removed that default.

## Use

```ts
import { createPaymentsClient, paymentsLanguages, paymentsMessages, paymentsModule } from "@eolent/payments";

const paymentsClient = createPaymentsClient({
  baseUrl: "https://api.example.com",
  getToken: () => session.getToken(),
}); // the options of createClient of @eolent/api-client
registry.register(paymentsModule());
catalog.register("payments", { ...paymentsMessages, ...paymentsLanguages });
// <PaymentsClientProvider client={paymentsClient}> around the shell
```

## How it appears in an application

The module does not render a page of its own. An Eolent application's web project draws one shell, `Shell` of `@eolent/shell`: the header, the menu, and the page of the current address. A frontend module hands the shell a description of its screens.

1. **The backend has the module.** The application's host references `Eolent.Payments` (and Invoicing, which it needs) and adds the module, so the API serves its operations and its permissions exist.
2. **Install the package** in the web project: `npm install @eolent/payments` (the kit is already there).
3. **Register it** in `src/modules/index.ts`: `registry.register(paymentsModule())` and `catalog.register("payments", { ...paymentsMessages, ...paymentsLanguages })`.
4. **Give it its client** in `src/App.tsx`: wrap the `<Shell>` in `<PaymentsClientProvider client={createPaymentsClient(options)}>`, with the same options (`baseUrl`, `getToken`) as the application's own client.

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
- `paymentsModule` (function): The frontend module: a route and a menu entry per screen (`/payments`, `/payments/:id`, `/payment-balances`, under the menu group _sales_), with the permission `Payments.Payments.Read`.
- `paymentsLanguages` (value): The other languages of the Payments screens, one lazy file each (German, Spanish, French, Italian, Brazilian Portuguese, Polish, Dutch, Slovak, Japanese, Simplified Chinese; machine drafts, unreviewed): register with `catalog.register("payments", { ...paymentsMessages, ...paymentsLanguages })` and the catalog loads a language when the person chooses it. Needs `@eolent/shell` 0.2.0-alpha.16 or later.
- `paymentsMessages` (const): The texts of the screens in English and Czech; every key starts with `payments.`.
- `PaymentsPage` (function): The payments: the list with its filters, the open record, and the form that records a payment.
- `PaymentDetail` (function): One record with its refunds and its reversal, and the actions refund and reverse.
- `RecordPaymentDialog` (function): The dialog with the form that records a payment (`POST /api/v1/payments`).
- `RefundDialog` (function): The dialog with the form that refunds a payment (`POST /api/v1/payments/{paymentId}/refunds`).
- `ReverseDialog` (function): The dialog with the form that reverses a record (`POST /api/v1/payments/{paymentId}/actions/reverse`).
- `BalancesPage` (function): The balances of the invoices that have a record, filtered by state or invoice.
- `apiFilterOf` (function): The filters of the payments grid in the form the API takes: the bounds of `paidAt` become instants.
- `canRefund` (function): Whether the screen offers a refund of a record: a payment that was not reversed; the backend decides.
- `canReverse` (function): Whether the screen offers a reversal of a record: a payment or a refund that was not reversed; the backend decides.
- `amountOf` (function): An amount typed in a form, with a point or a comma, as the number the API takes; text that is not a number is `null`.
- `stateVariant` (function): The look of the badge of a balance state.
- `balanceStates` (const): The states of a balance: `unpaid`, `partlyPaid`, `paid`, `overpaid`.
- `channels` (const): Where the payer was: `inPerson`, `remote`, `postalCollection`.
- `kinds` (const): The kinds of a record: `payment`, `refund`, `reversal`.
- `methods` (const): How the money moved: the ten methods of an invoice's payment method.
- `methodsWithDefaultChannel` (const): The methods the module declares a default channel for (`cash`, `bankTransfer`).
- `readPayments` (const): The permission `Payments.Payments.Read`.
- `recordPayments` (const): The permission `Payments.Payments.Record`.
- `refundPayments` (const): The permission `Payments.Payments.Refund`.
- `reversePayments` (const): The permission `Payments.Payments.Reverse`.
- `BalanceResponse` (type): The balance of one invoice.
- `BalanceState` (type): One of the states of a balance.
- `Channel` (type): One of the channels.
- `Kind` (type): One of the kinds of a record.
- `Method` (type): One of the methods.
- `PaymentResponse` (type): One record with its refunds and its reversal.
- `PaymentRow` (type): One record of the list.
- `RecordPaymentBody` (type): The body of a new payment.
- `RefundBody` (type): The body of a refund.
- `ReverseBody` (type): The body of a reversal.

Source and documentation: https://github.com/eolent/eolent-payments-react. Licence: Apache-2.0.
