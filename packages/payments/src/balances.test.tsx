// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { BalancesPage, stateVariant } from "./balances.tsx";
import { Wrapper, fakeClient, problem, stubDialogs } from "./test-support.tsx";

stubDialogs();
afterEach(cleanup);

const balance = (invoiceId: string, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: invoiceId,
  invoiceId,
  sellerId: "11111111-1111-4111-8111-111111111111",
  invoiceNumber: "2026-0001",
  currency: "CZK",
  grandTotal: 121,
  paidAmount: 60.5,
  outstanding: 60.5,
  state: "partlyPaid",
  version: 3,
  createdAt: "2026-12-11T09:31:00Z",
  updatedAt: "2026-12-11T09:31:00Z",
  ...over,
});

describe("BalancesPage", () => {
  it("lists the balance of each invoice with its state in words", async () => {
    const { client, calls } = fakeClient({
      "GET /api/v1/payment-balances": () => ({
        items: [
          balance("22222222-2222-4222-8222-222222222222"),
          balance("33333333-3333-4333-8333-333333333333", {
            invoiceNumber: "2026-0002",
            state: "paid",
            outstanding: 0,
            paidAmount: 121,
          }),
        ],
        nextCursor: null,
      }),
    });
    render(
      <Wrapper client={client} permissions={["Payments.Payments.Read"]}>
        <BalancesPage />
      </Wrapper>,
    );
    expect(await screen.findByText("Partly paid")).toBeTruthy();
    const paidRow = screen.getByText("2026-0002").closest("tr");
    expect(paidRow?.textContent).toContain("Paid");
    expect(paidRow?.textContent).not.toContain("Partly");
    expect(calls[0]?.options).toMatchObject({ query: { limit: 25 } });
  });

  it("says that an invoice with no record has no balance", async () => {
    const { client } = fakeClient({
      "GET /api/v1/payment-balances": () => ({ items: [], nextCursor: null }),
    });
    render(
      <Wrapper client={client}>
        <BalancesPage />
      </Wrapper>,
    );
    expect(await screen.findByText("No invoice has a balance yet.")).toBeTruthy();
  });

  it("shows the problem of a list that failed, and writes in Czech", async () => {
    const { client } = fakeClient({
      "GET /api/v1/payment-balances": () => {
        throw problem(500, "Boom", "Nothing to show");
      },
    });
    render(
      <Wrapper client={client} culture="cs">
        <BalancesPage />
      </Wrapper>,
    );
    expect(await screen.findByText("Nothing to show")).toBeTruthy();
    expect(screen.getByText("Zůstatky faktur")).toBeTruthy();
  });

  it("colours the states: paid green, overpaid as a warning, the others outlined", () => {
    expect(stateVariant("paid")).toBe("success");
    expect(stateVariant("overpaid")).toBe("destructive");
    expect(stateVariant("unpaid")).toBe("outline");
    expect(stateVariant("partlyPaid")).toBe("outline");
  });
});
