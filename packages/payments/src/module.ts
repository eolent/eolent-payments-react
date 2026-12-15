import type { ComponentType } from "react";
import type { ModuleRegistration } from "@eolent/core";
import { BalancesPage } from "./balances.tsx";
import { PaymentsPage } from "./payments.tsx";
import { readPayments } from "./types.ts";

/**
 * The frontend module of Payments: a route and a menu entry per screen, with the permission of the backend manifest (`Payments.Payments.Read`; recording, refunding and reversing are checked where the buttons are,
 * `Payments.Payments.Record`, `.Refund` and `.Reverse`). Register it with `registry.register(paymentsModule())`, give the shell a `PaymentsClientProvider`, and register `paymentsMessages` in the message catalog.
 * The payments page also opens a record (`/payments/:id`) and the "+ Create" entry opens the form that records a payment.
 */
export function paymentsModule(): ModuleRegistration<ComponentType> {
  return {
    name: "Payments",
    routes: [
      { id: "payments.payments", path: "/payments", component: PaymentsPage, permission: readPayments },
      { id: "payments.record", path: "/payments/:id", component: PaymentsPage, permission: readPayments },
      {
        id: "payments.balances",
        path: "/payment-balances",
        component: BalancesPage,
        permission: readPayments,
      },
    ],
    menu: [
      {
        id: "payments.menu.payments",
        label: "payments.menu.payments",
        route: "payments.payments",
        order: 30,
        group: "sales",
        permission: readPayments,
      },
      {
        id: "payments.menu.balances",
        label: "payments.menu.balances",
        route: "payments.balances",
        order: 31,
        group: "sales",
        permission: readPayments,
      },
    ],
  };
}
