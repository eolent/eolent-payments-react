import type { PaymentsPaths } from "./api.ts";

type JsonBody<Op> = Op extends { responses: { 200: { content: { "application/json": infer B } } } }
  ? B
  : never;
type JsonRequest<Op> = Op extends { requestBody: { content: { "application/json": infer B } } } ? B : never;

/**
 * One payment record as the API shows it, with the refunds that point at it and the reversal that cancels it (`GET /api/v1/payments/{paymentId}`). The description of this operation lists only `refunds` and `reversal` as required,
 * although the backend always writes every field of a record (the list's rows list them all), so the type states the fields as present: a gap of the description to fix in the backend, not a case the screens handle.
 */
export type PaymentResponse = Required<JsonBody<PaymentsPaths["/api/v1/payments/{paymentId}"]["get"]>>;
/** One record of the list (`GET /api/v1/payments`). */
export type PaymentRow = JsonBody<PaymentsPaths["/api/v1/payments"]["get"]>["items"][number];
/** The balance of one invoice: the grand total, what was paid, what is outstanding and the state. */
export type BalanceResponse = JsonBody<PaymentsPaths["/api/v1/payment-balances"]["get"]>["items"][number];

/** The body of a new payment. */
export type RecordPaymentBody = JsonRequest<PaymentsPaths["/api/v1/payments"]["post"]>;
/** The body of a refund. */
export type RefundBody = JsonRequest<PaymentsPaths["/api/v1/payments/{paymentId}/refunds"]["post"]>;
/** The body of a reversal. */
export type ReverseBody = JsonRequest<PaymentsPaths["/api/v1/payments/{paymentId}/actions/reverse"]["post"]>;

/** The permissions of the backend manifest (`Payments.Payments.*`). */
export const readPayments = "Payments.Payments.Read";
export const recordPayments = "Payments.Payments.Record";
export const refundPayments = "Payments.Payments.Refund";
export const reversePayments = "Payments.Payments.Reverse";

/** The kinds of a record. */
export const kinds = ["payment", "refund", "reversal"] as const;
export type Kind = (typeof kinds)[number];
/** How the money moved (PRD section 3), the list of an invoice's payment method. */
export const methods = [
  "bankTransfer",
  "qrPayment",
  "cash",
  "card",
  "cashOnDelivery",
  "voucher",
  "cheque",
  "virtualAsset",
  "offset",
  "other",
] as const;
export type Method = (typeof methods)[number];
/** Where the payer was (PRD section 3). */
export const channels = ["inPerson", "remote", "postalCollection"] as const;
export type Channel = (typeof channels)[number];
/** The states of a balance (PRD P5). */
export const balanceStates = ["unpaid", "partlyPaid", "paid", "overpaid"] as const;
export type BalanceState = (typeof balanceStates)[number];

/**
 * The methods whose channel the module declares a default for (`cash` is in person, `bank transfer` is remote). A tenant administrator can change a default (PRD H2), and the screen cannot read
 * the setting, so it asks for the channel in words for every other method and leaves it optional for these two: when the backend still refuses a record without a channel it says so on the field.
 */
export const methodsWithDefaultChannel: ReadonlySet<string> = new Set(["cash", "bankTransfer"]);
