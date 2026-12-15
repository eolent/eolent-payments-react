import { describe, expect, it } from "vitest";
import { paymentsMessages } from "./messages.ts";
import { paymentsModule } from "./module.ts";

describe("paymentsModule", () => {
  const module = paymentsModule();

  it("has a route per screen, the record under the payments, and the read permission on all of them", () => {
    expect(module.routes?.map((route) => route.path)).toEqual([
      "/payments",
      "/payments/:id",
      "/payment-balances",
    ]);
    expect(module.routes?.every((route) => route.permission === "Payments.Payments.Read")).toBe(true);
  });

  it("has a menu entry per list, under sales, that names a route and a text of its own", () => {
    const routes = new Set(module.routes?.map((route) => route.id));
    for (const entry of module.menu ?? []) {
      expect(routes.has(entry.route)).toBe(true);
      expect(entry.group).toBe("sales");
      expect(paymentsMessages.en?.[entry.label]).toBeDefined();
      expect(paymentsMessages.cs?.[entry.label]).toBeDefined();
    }
    expect(module.menu).toHaveLength(2);
  });
});
