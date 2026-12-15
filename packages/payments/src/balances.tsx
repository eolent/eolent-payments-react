import { useMemo } from "react";
import type { ReactNode } from "react";
import { ProblemAlert, useGridLabels, useGridQuery, useT } from "@eolent/shell";
import { useList } from "@eolent/shell/data";
import { Badge, DataGrid, EmptyState, LoadMore, Page, Text, Toolbar, Button } from "@eolent/ui";
import type { GridColumn } from "@eolent/ui";
import type { PaymentsFilterableProperties, PaymentsSortableProperties } from "./api.ts";
import { useClient } from "./client.tsx";
import { useMoney } from "./format.ts";
import { balanceStates } from "./types.ts";
import type { BalanceResponse } from "./types.ts";

const path = "/api/v1/payment-balances";
const sortable: readonly PaymentsSortableProperties[typeof path][] = ["invoiceId"];
const filterable: readonly PaymentsFilterableProperties[typeof path][] = ["invoiceId", "state"];

/** The badge of a state: green when paid, outlined while unpaid or partly paid, and the warning colour when overpaid. */
export function stateVariant(state: string): "success" | "outline" | "destructive" {
  return state === "paid" ? "success" : state === "overpaid" ? "destructive" : "outline";
}

/**
 * The balances of the invoices that have a record (`GET /api/v1/payment-balances`, PRD B3): the grand total, what was paid, what is outstanding and the state, filtered by state or invoice. An invoice with no
 * record has no balance and is not listed (PRD P6).
 */
export function BalancesPage(): ReactNode {
  const t = useT();
  const client = useClient();
  const money = useMoney();
  const labels = useGridLabels();
  const grid = useGridQuery<
    PaymentsSortableProperties[typeof path],
    PaymentsFilterableProperties[typeof path]
  >({
    sortable,
    filterable,
  });
  const list = useList(
    (cursor, signal) =>
      client.get(path, {
        query: { limit: 25, ...(cursor === undefined ? {} : { cursor }) },
        sort: grid.apiSort,
        filter: grid.apiFilter,
        signal,
      }),
    [grid.key, client],
  );
  const columns = useMemo<readonly GridColumn<BalanceResponse>[]>(
    () => [
      {
        id: "invoiceId",
        header: t("payments.field.invoice"),
        sortable: true,
        hideable: false,
        filter: { kind: "text" },
        cell: (row) => row.invoiceNumber ?? row.invoiceId.slice(0, 8),
      },
      {
        id: "state",
        header: t("payments.balance.state"),
        filter: {
          kind: "select",
          options: balanceStates.map((state) => ({ value: state, label: t(`payments.state.${state}`) })),
        },
        cell: (row) => <Badge variant={stateVariant(row.state)}>{t(`payments.state.${row.state}`)}</Badge>,
      },
      {
        id: "grandTotal",
        header: t("payments.balance.grandTotal"),
        cell: (row) => <Text mono>{money(row.grandTotal, row.currency)}</Text>,
      },
      {
        id: "paidAmount",
        header: t("payments.balance.paidAmount"),
        cell: (row) => <Text mono>{money(row.paidAmount, row.currency)}</Text>,
      },
      {
        id: "outstanding",
        header: t("payments.balance.outstanding"),
        cell: (row) => <Text mono>{money(row.outstanding, row.currency)}</Text>,
      },
    ],
    [t, money],
  );
  return (
    <Page title={t("payments.balances.title")}>
      <Text tone="muted">{t("payments.balances.intro")}</Text>
      {grid.filtered ? (
        <Toolbar>
          <Button variant="ghost" onClick={grid.clear}>
            {t("shell.grid.clear")}
          </Button>
        </Toolbar>
      ) : null}
      {list.problem === undefined ? null : <ProblemAlert problem={list.problem} onRetry={list.reload} />}
      <DataGrid
        columns={columns}
        rows={list.items}
        getRowId={(row) => row.id}
        labels={labels}
        sort={grid.sort}
        onSortChange={grid.onSortChange}
        filters={grid.filters}
        onFiltersChange={grid.onFiltersChange}
        loading={list.loading}
        empty={
          list.problem === undefined ? (
            <EmptyState>{grid.filtered ? t("shell.grid.noMatch") : t("payments.balances.none")}</EmptyState>
          ) : undefined
        }
      />
      <LoadMore
        hasMore={list.hasMore}
        loading={list.loading}
        onMore={list.more}
        label={t("shell.list.more")}
        loadingLabel={t("shell.loading")}
      />
    </Page>
  );
}
