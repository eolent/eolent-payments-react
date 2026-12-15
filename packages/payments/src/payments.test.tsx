// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { apiFilterOf, canRefund, canReverse, PaymentsPage } from "./payments.tsx";
import { amountOf } from "./forms.tsx";
import { Wrapper, fakeClient, problem, stubDialogs } from "./test-support.tsx";

stubDialogs();
afterEach(cleanup);

const seller = "11111111-1111-4111-8111-111111111111";
const invoice = "22222222-2222-4222-8222-222222222222";
const rowOf = (id: string, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id,
  sellerId: seller,
  invoiceId: invoice,
  invoiceNumber: "2026-0001",
  kind: "payment",
  originalPaymentId: null,
  method: "bankTransfer",
  channel: "remote",
  paidAt: "2026-12-11T09:30:00Z",
  amount: 100,
  currency: "CZK",
  accountingAmount: 100,
  accountingCurrency: "CZK",
  locationCode: null,
  registerCode: null,
  receiptNumber: null,
  note: null,
  recordedAtConfirmation: false,
  recordedBy: null,
  recordedAt: "2026-12-11T09:31:00Z",
  createdAt: "2026-12-11T09:31:00Z",
  updatedAt: "2026-12-11T09:31:00Z",
  ...over,
});
const first = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const second = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const all = [
  "Payments.Payments.Read",
  "Payments.Payments.Record",
  "Payments.Payments.Refund",
  "Payments.Payments.Reverse",
];

const one = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  ...rowOf(first),
  refunds: [
    rowOf(second, { kind: "refund", amount: -30, paidAt: "2026-12-12T10:00:00Z", originalPaymentId: first }),
  ],
  reversal: null,
  ...over,
});

const listing = (items: readonly Record<string, unknown>[] = [rowOf(first)]) => ({
  "GET /api/v1/payments": () => ({ items, nextCursor: null }),
});

describe("PaymentsPage", () => {
  it("lists the records newest first, with the amount and the method in words", async () => {
    const { client, calls } = fakeClient(listing());
    render(
      <Wrapper client={client} permissions={all}>
        <PaymentsPage />
      </Wrapper>,
    );
    expect(await screen.findByText("Bank transfer")).toBeTruthy();
    expect(screen.getByText("2026-0001")).toBeTruthy();
    const call = calls.find((c) => c.method === "GET");
    expect(call?.options).toMatchObject({ query: { limit: 25 }, sort: ["-paidAt"] });
  });

  it("says so when no payment was recorded", async () => {
    const { client } = fakeClient(listing([]));
    render(
      <Wrapper client={client} permissions={all}>
        <PaymentsPage />
      </Wrapper>,
    );
    expect(await screen.findByText("No payment has been recorded yet.")).toBeTruthy();
  });

  it("shows the problem of a list that failed", async () => {
    const { client } = fakeClient({
      "GET /api/v1/payments": () => {
        throw problem(403, "Forbidden", "No access to payments");
      },
    });
    render(
      <Wrapper client={client} permissions={all}>
        <PaymentsPage />
      </Wrapper>,
    );
    expect(await screen.findByText("No access to payments")).toBeTruthy();
  });

  it("writes in Czech", async () => {
    const { client } = fakeClient(listing());
    render(
      <Wrapper client={client} permissions={all} culture="cs">
        <PaymentsPage />
      </Wrapper>,
    );
    expect(await screen.findByText("Bankovní převod")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Zaznamenat platbu" }).length).toBeGreaterThan(0);
  });

  it("offers recording only to a person who may record", async () => {
    const { client } = fakeClient(listing());
    render(
      <Wrapper client={client} permissions={["Payments.Payments.Read"]}>
        <PaymentsPage />
      </Wrapper>,
    );
    await screen.findByText("Bank transfer");
    expect(screen.queryByRole("button", { name: "Record a payment" })).toBeNull();
  });
});

describe("recording a payment", () => {
  const open = async (permissions = all) => {
    const made = fakeClient({
      ...listing(),
      "POST /api/v1/payments": () => rowOf("cccccccc-cccc-4ccc-8ccc-cccccccccccc"),
    });
    render(
      <Wrapper client={made.client} permissions={permissions}>
        <PaymentsPage />
      </Wrapper>,
    );
    await screen.findByText("Bank transfer");
    fireEvent.click(screen.getByRole("button", { name: "Record a payment" }));
    const dialog = await screen.findByRole("dialog");
    return { ...made, dialog };
  };
  const fill = (dialog: HTMLElement, values: Record<string, string>): void => {
    for (const [label, value] of Object.entries(values)) {
      fireEvent.change(within(dialog).getByLabelText(label), { target: { value } });
    }
  };
  const submit = (dialog: HTMLElement): void => {
    fireEvent.click(within(dialog).getByRole("button", { name: "Record" }));
  };

  it("sends nothing while a required value is missing", async () => {
    const { calls, dialog } = await open();
    submit(dialog);
    await within(dialog).findAllByText(/required/i);
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("asks where the payer was for a method with no usual answer, and sends nothing until it is chosen", async () => {
    const { calls, dialog } = await open();
    fill(dialog, { "Seller (id)": seller, Method: "card", Amount: "50", Currency: "czk" });
    submit(dialog);
    expect(
      await within(dialog).findByText("Choose where the payer was: this method has no usual answer."),
    ).toBeTruthy();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
    fill(dialog, { "Where was the payer?": "inPerson" });
    submit(dialog);
    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST")).toBe(true);
    });
  });

  it("lets a cash payment leave the channel empty, and sends the body with one idempotency key", async () => {
    const { calls, dialog } = await open();
    fill(dialog, {
      "Seller (id)": seller,
      Method: "cash",
      Amount: "12,5",
      Currency: "czk",
      "Invoice (id)": invoice,
      "Receipt number": "R-1",
    });
    submit(dialog);
    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST")).toBe(true);
    });
    const post = calls.find((c) => c.method === "POST");
    expect(post?.path).toBe("/api/v1/payments");
    expect(post?.options).toMatchObject({
      body: {
        sellerId: seller,
        invoiceId: invoice,
        method: "cash",
        channel: null,
        amount: 12.5,
        currency: "CZK",
        accountingAmount: null,
        receiptNumber: "R-1",
        note: null,
      },
    });
    const body = post?.options?.body as { paidAt: string };
    expect(new Date(body.paidAt).toISOString()).toBe(body.paidAt);
    const headers = post?.options?.headers as Record<string, string>;
    expect(headers["Idempotency-Key"]).toMatch(/^[0-9a-f-]{36}$/);
    // The list is read again after the record.
    await waitFor(() => {
      expect(calls.filter((c) => c.method === "GET").length).toBeGreaterThan(1);
    });
  });

  it("shows the problem of a refused record and keeps the form open", async () => {
    const made = fakeClient({
      ...listing(),
      "POST /api/v1/payments": () => {
        throw problem(422, "Payments.Payment.InvoiceNotConfirmed", "The invoice is not confirmed");
      },
    });
    render(
      <Wrapper client={made.client} permissions={all}>
        <PaymentsPage />
      </Wrapper>,
    );
    await screen.findByText("Bank transfer");
    fireEvent.click(screen.getByRole("button", { name: "Record a payment" }));
    const dialog = await screen.findByRole("dialog");
    fill(dialog, { "Seller (id)": seller, Method: "cash", Amount: "5", Currency: "CZK" });
    submit(dialog);
    expect(await within(dialog).findByText("The invoice is not confirmed")).toBeTruthy();
    expect(dialog.hasAttribute("open")).toBe(true);
  });
});

describe("one record", () => {
  const openRecord = async (
    answers: Record<string, (o: Record<string, unknown> | undefined) => unknown> = {},
  ) => {
    const made = fakeClient({
      ...listing(),
      "GET /api/v1/payments/{paymentId}": () => one(),
      ...answers,
    });
    render(
      <Wrapper client={made.client} permissions={all}>
        <PaymentsPage />
      </Wrapper>,
    );
    fireEvent.click(await screen.findByRole("link", { name: /Dec 11, 2026/ }));
    await screen.findByText("Refunds");
    return made;
  };

  it("shows the fields and the refunds that point at the record", async () => {
    const { calls } = await openRecord();
    expect(calls.find((c) => c.path === "/api/v1/payments/{paymentId}")?.options).toMatchObject({
      path: { paymentId: first },
    });
    expect(screen.getByRole("table", { name: "Refunds" })).toBeTruthy();
  });

  it("refunds with the method, the amount and one idempotency key", async () => {
    const { calls } = await openRecord({
      "POST /api/v1/payments/{paymentId}/refunds": () => rowOf(second, { kind: "refund" }),
    });
    fireEvent.click(screen.getByRole("button", { name: "Refund" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Amount"), { target: { value: "20" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Refund" }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST")).toBe(true);
    });
    const post = calls.find((c) => c.method === "POST");
    expect(post?.options).toMatchObject({
      path: { paymentId: first },
      body: { method: "bankTransfer", amount: 20, channel: null },
    });
    expect((post?.options?.headers as Record<string, string>)["Idempotency-Key"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("reverses a record after the person confirms it in the dialog", async () => {
    const { calls } = await openRecord({
      "POST /api/v1/payments/{paymentId}/actions/reverse": () =>
        rowOf(second, { kind: "reversal", amount: -100 }),
    });
    fireEvent.click(screen.getByRole("button", { name: "Reverse" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/cannot be undone/)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Note"), { target: { value: "  entered twice  " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Reverse" }));
    await waitFor(() => {
      expect(calls.some((c) => c.method === "POST")).toBe(true);
    });
    expect(calls.find((c) => c.method === "POST")?.options).toMatchObject({
      path: { paymentId: first },
      body: { note: "entered twice" },
    });
  });

  it("shows the reason when the backend refuses a refund and keeps the dialog open", async () => {
    await openRecord({
      "POST /api/v1/payments/{paymentId}/refunds": () => {
        throw problem(422, "Payments.Refund.TooMuch", "More than was paid");
      },
    });
    fireEvent.click(screen.getByRole("button", { name: "Refund" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Amount"), { target: { value: "500" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Refund" }));
    expect(await within(dialog).findByText("More than was paid")).toBeTruthy();
    expect(dialog.hasAttribute("open")).toBe(true);
  });

  it("offers neither action on a reversed record, and only the reversal on a refund", () => {
    expect(canRefund({ kind: "payment", reversal: null })).toBe(true);
    expect(canRefund({ kind: "payment", reversal: {} as never })).toBe(false);
    expect(canRefund({ kind: "refund", reversal: null })).toBe(false);
    expect(canReverse({ kind: "refund", reversal: null })).toBe(true);
    expect(canReverse({ kind: "reversal", reversal: null })).toBe(false);
    expect(canReverse({ kind: "payment", reversal: {} as never })).toBe(false);
  });

  it("hides the actions from a person who may only read", async () => {
    const made = fakeClient({ ...listing(), "GET /api/v1/payments/{paymentId}": () => one() });
    render(
      <Wrapper client={made.client} permissions={["Payments.Payments.Read"]}>
        <PaymentsPage />
      </Wrapper>,
    );
    fireEvent.click(await screen.findByRole("link", { name: /Dec 11, 2026/ }));
    await screen.findByText("Refunds");
    expect(screen.queryByRole("button", { name: "Refund" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reverse" })).toBeNull();
  });
});

describe("helpers", () => {
  it("reads an amount with a point or a comma and refuses what is not a number", () => {
    expect(amountOf("12,50")).toBe(12.5);
    expect(amountOf(" 7 ")).toBe(7);
    expect(amountOf("")).toBeNull();
    expect(amountOf("abc")).toBeNull();
    expect(amountOf(undefined)).toBeNull();
  });

  it("turns the bounds of the paidAt range into instants, the upper one to the end of its minute", () => {
    const filter = apiFilterOf({
      "paidAt[gte]": "2026-12-11T09:30",
      "paidAt[lte]": "2026-12-11T10:30",
      kind: "refund",
      method: "",
    });
    expect(filter.kind).toBe("refund");
    expect("method" in filter).toBe(false);
    expect(
      new Date(filter["paidAt[lte]"] ?? "").getTime() - new Date(filter["paidAt[gte]"] ?? "").getTime(),
    ).toBe(3_600_000 + 59_999);
  });
});
