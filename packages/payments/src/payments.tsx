import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { Allowed, usePermission } from "@eolent/core/react";
import {
  ProblemAlert,
  RecordLink,
  useCreateRequest,
  useGridLabels,
  useGridQuery,
  useSelectedRecord,
  useT,
} from "@eolent/shell";
import { useList, useResource } from "@eolent/shell/data";
import {
  Badge,
  Button,
  DataGrid,
  Detail,
  DetailList,
  EmptyState,
  Inline,
  LoadMore,
  Page,
  Section,
  Spinner,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Text,
  Toolbar,
} from "@eolent/ui";
import type { GridColumn } from "@eolent/ui";
import { useClient } from "./client.tsx";
import { RecordPaymentDialog, RefundDialog, ReverseDialog } from "./forms.tsx";
import { useDateTime, useMoney } from "./format.ts";
import type { PaymentsFilterableProperties, PaymentsSortableProperties } from "./api.ts";
import { channels, kinds, methods, recordPayments, refundPayments, reversePayments } from "./types.ts";
import type { PaymentResponse, PaymentRow } from "./types.ts";

const path = "/api/v1/payments";
const base = "/payments";
const sortable: readonly PaymentsSortableProperties[typeof path][] = ["paidAt"];
const filterable: readonly PaymentsFilterableProperties[typeof path][] = [
  "sellerId",
  "invoiceId",
  "kind",
  "method",
  "channel",
  "paidAt",
];

/** A date-time field's value (`2026-12-11T09:30`, local) as the instant the API filters by; the upper bound of a range takes the whole minute. */
function instantOf(local: string, upper: boolean): string {
  const moment = new Date(local);
  if (Number.isNaN(moment.getTime())) {
    return local;
  }
  return new Date(moment.getTime() + (upper ? 59_999 : 0)).toISOString();
}

/** The filters of the grid in the form the API takes: the bounds of `paidAt` are instants, the rest is as typed or chosen. */
export function apiFilterOf(filter: Readonly<Record<string, string | undefined>>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(filter)) {
    if (value === undefined || value === "") {
      continue;
    }
    result[key] =
      key === "paidAt[gte]"
        ? instantOf(value, false)
        : key === "paidAt[lte]"
          ? instantOf(value, true)
          : value;
  }
  return result;
}

/** Whether a record can still be refunded or reversed as far as the screen can tell; the backend decides (PRD P2, P3) and says why when it refuses. */
export function canRefund(payment: Pick<PaymentResponse, "kind" | "reversal">): boolean {
  return payment.kind === "payment" && payment.reversal === null;
}
export function canReverse(payment: Pick<PaymentResponse, "kind" | "reversal">): boolean {
  return payment.kind !== "reversal" && payment.reversal === null;
}

/**
 * The payments: the records of money received and given back (`GET /api/v1/payments`, PRD A1), filtered by seller, invoice, kind, method, channel and a range of `paidAt`, newest first; the sort, the filters and the
 * open record are in the address (`/payments/<id>`). A person with `Payments.Payments.Record` records a payment from here; the open record shows its refunds and reversal and offers the refund and the reversal.
 */
export function PaymentsPage(): ReactNode {
  const t = useT();
  const client = useClient();
  const dateTime = useDateTime();
  const money = useMoney();
  const labels = useGridLabels();
  const grid = useGridQuery<
    PaymentsSortableProperties[typeof path],
    PaymentsFilterableProperties[typeof path]
  >({
    sortable,
    filterable,
    defaultSort: ["-paidAt"],
  });
  const [selected, setSelected] = useSelectedRecord(base);
  const [recording, setRecording] = useState(false);
  const canRecord = usePermission(recordPayments);
  useCreateRequest(() => {
    if (canRecord) {
      setRecording(true);
    }
  });
  const list = useList(
    (cursor, signal) =>
      client.get(path, {
        query: { limit: 25, ...(cursor === undefined ? {} : { cursor }) },
        sort: grid.apiSort,
        filter: apiFilterOf(grid.apiFilter),
        signal,
      }),
    [grid.key, client],
  );
  const columns = useMemo<readonly GridColumn<PaymentRow>[]>(
    () => [
      {
        id: "paidAt",
        header: t("payments.field.paidAt"),
        sortable: true,
        hideable: false,
        filter: { kind: "range", type: "datetime" },
        cell: (row) => (
          <RecordLink
            base={base}
            id={row.id}
            variant="ghost"
            size="sm"
            onSelect={() => {
              setSelected(row.id);
            }}
          >
            {dateTime(row.paidAt)}
          </RecordLink>
        ),
      },
      {
        id: "kind",
        header: t("payments.field.kind"),
        filter: {
          kind: "select",
          options: kinds.map((kind) => ({ value: kind, label: t(`payments.kind.${kind}`) })),
        },
        cell: (row) => <Badge variant="outline">{t(`payments.kind.${row.kind}`)}</Badge>,
      },
      {
        id: "amount",
        header: t("payments.field.amount"),
        cell: (row) => <Text mono>{money(row.amount, row.currency)}</Text>,
      },
      {
        id: "method",
        header: t("payments.field.method"),
        filter: {
          kind: "select",
          options: methods.map((method) => ({ value: method, label: t(`payments.method.${method}`) })),
        },
        cell: (row) => t(`payments.method.${row.method}`),
      },
      {
        id: "channel",
        header: t("payments.field.channel"),
        filter: {
          kind: "select",
          options: channels.map((channel) => ({ value: channel, label: t(`payments.channel.${channel}`) })),
        },
        cell: (row) => t(`payments.channel.${row.channel}`),
        initiallyHidden: true,
      },
      {
        id: "invoiceId",
        header: t("payments.field.invoice"),
        filter: { kind: "text" },
        cell: (row) => row.invoiceNumber ?? "",
      },
      {
        id: "sellerId",
        header: t("payments.field.seller"),
        filter: { kind: "text" },
        cell: (row) => <Text mono>{row.sellerId.slice(0, 8)}</Text>,
        initiallyHidden: true,
      },
    ],
    [t, dateTime, money, setSelected],
  );
  return (
    <Page
      title={t("payments.list.title")}
      actions={
        <Allowed permission={recordPayments}>
          <Button
            onClick={() => {
              setRecording(true);
            }}
          >
            {t("payments.list.new")}
          </Button>
        </Allowed>
      }
      detail={
        selected === undefined ? null : (
          <PaymentDetail
            key={selected}
            id={selected}
            onClose={() => {
              setSelected(undefined);
            }}
            onOpen={setSelected}
            onChanged={list.reload}
          />
        )
      }
    >
      <Text tone="muted">{t("payments.list.intro")}</Text>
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
        selectedId={selected}
        loading={list.loading}
        empty={
          list.problem === undefined ? (
            <EmptyState>{grid.filtered ? t("shell.grid.noMatch") : t("payments.list.none")}</EmptyState>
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
      <RecordPaymentDialog
        open={recording}
        onClose={() => {
          setRecording(false);
        }}
        onRecorded={() => {
          setRecording(false);
          list.reload();
        }}
      />
    </Page>
  );
}

/**
 * One record with the refunds that point at it and the reversal that cancels it (`GET /api/v1/payments/{paymentId}`): its fields, the links to its refunds, its reversal and the record it refunds or
 * reverses, and the actions the person may take (refund, reverse). After an action the record and `onChanged` (the list behind it) are read again.
 */
export function PaymentDetail(props: {
  readonly id: string;
  readonly onClose: () => void;
  readonly onOpen: (id: string) => void;
  readonly onChanged: () => void;
}): ReactNode {
  const t = useT();
  const client = useClient();
  const dateTime = useDateTime();
  const money = useMoney();
  const { id } = props;
  const { result, reload } = useResource(
    // The description lists only `refunds` and `reversal` as required (see `PaymentResponse`), so the answer is read as the record the backend always writes.
    async (signal) =>
      (await client.get("/api/v1/payments/{paymentId}", {
        path: { paymentId: id },
        signal,
      })) as PaymentResponse,
    [client, id],
  );
  const [refunding, setRefunding] = useState<PaymentResponse | undefined>(undefined);
  const [reversing, setReversing] = useState<PaymentResponse | undefined>(undefined);
  const mayRefund = usePermission(refundPayments);
  const mayReverse = usePermission(reversePayments);
  if (result.state === "loading") {
    return <Spinner label={t("shell.loading")} />;
  }
  if (result.state === "failed") {
    return <ProblemAlert problem={result.problem} onRetry={reload} />;
  }
  const payment = result.value;
  const changed = (): void => {
    reload();
    props.onChanged();
  };
  const open = (target: string): ReactNode => (
    <RecordLink
      base={base}
      id={target}
      variant="ghost"
      size="sm"
      onSelect={() => {
        props.onOpen(target);
      }}
    >
      {t("payments.detail.title")}
    </RecordLink>
  );
  return (
    <Section
      title={t(`payments.kind.${payment.kind}`)}
      level={2}
      actions={
        <Inline gap="sm">
          {mayRefund && canRefund(payment) ? (
            <Button
              variant="outline"
              onClick={() => {
                setRefunding(payment);
              }}
            >
              {t("payments.refund.action")}
            </Button>
          ) : null}
          {mayReverse && canReverse(payment) ? (
            <Button
              variant="outline"
              onClick={() => {
                setReversing(payment);
              }}
            >
              {t("payments.reverse.action")}
            </Button>
          ) : null}
          <Button variant="ghost" onClick={props.onClose}>
            {t("payments.close")}
          </Button>
        </Inline>
      }
    >
      <Stack>
        {payment.reversal === null ? null : <Text tone="muted">{t("payments.detail.reversed")}</Text>}
        <DetailList columns={2}>
          <Detail label={t("payments.field.amount")}>{money(payment.amount, payment.currency)}</Detail>
          <Detail label={t("payments.field.paidAt")}>{dateTime(payment.paidAt)}</Detail>
          <Detail label={t("payments.field.method")}>{t(`payments.method.${payment.method}`)}</Detail>
          <Detail label={t("payments.field.channel")}>{t(`payments.channel.${payment.channel}`)}</Detail>
          {payment.invoiceNumber === null ? null : (
            <Detail label={t("payments.field.invoiceNumber")}>{payment.invoiceNumber}</Detail>
          )}
          {payment.currency === payment.accountingCurrency ? null : (
            <Detail label={t("payments.field.accountingAmount")}>
              {money(payment.accountingAmount, payment.accountingCurrency)}
            </Detail>
          )}
          {payment.locationCode === null ? null : (
            <Detail label={t("payments.field.location")}>{payment.locationCode}</Detail>
          )}
          {payment.registerCode === null ? null : (
            <Detail label={t("payments.field.register")}>{payment.registerCode}</Detail>
          )}
          {payment.receiptNumber === null ? null : (
            <Detail label={t("payments.field.receipt")}>{payment.receiptNumber}</Detail>
          )}
          {payment.note === null ? null : <Detail label={t("payments.field.note")}>{payment.note}</Detail>}
          <Detail label={t("payments.field.recordedAt")}>{dateTime(payment.recordedAt)}</Detail>
          {payment.originalPaymentId === null ? null : (
            <Detail label={t("payments.field.original")}>{open(payment.originalPaymentId)}</Detail>
          )}
        </DetailList>
        {payment.recordedAtConfirmation ? (
          <Text tone="muted">{t("payments.detail.atConfirmation")}</Text>
        ) : null}
        {payment.kind === "payment" ? (
          <Section title={t("payments.detail.refunds")} level={3}>
            {payment.refunds.length === 0 ? (
              <Text tone="muted">{t("payments.detail.noRefunds")}</Text>
            ) : (
              <Table aria-label={t("payments.detail.refunds")}>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("payments.field.paidAt")}</TableHead>
                    <TableHead>{t("payments.field.amount")}</TableHead>
                    <TableHead>{t("payments.field.method")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payment.refunds.map((refund) => (
                    <TableRow key={refund.id}>
                      <TableCell nowrap>
                        <RecordLink
                          base={base}
                          id={refund.id}
                          variant="ghost"
                          size="sm"
                          onSelect={() => {
                            props.onOpen(refund.id);
                          }}
                        >
                          {dateTime(refund.paidAt)}
                        </RecordLink>
                      </TableCell>
                      <TableCell numeric>{money(refund.amount, refund.currency)}</TableCell>
                      <TableCell>{t(`payments.method.${refund.method}`)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Section>
        ) : null}
        {payment.reversal === null ? null : (
          <Section title={t("payments.detail.reversal")} level={3}>
            <DetailList columns={2}>
              <Detail label={t("payments.field.paidAt")}>{dateTime(payment.reversal.paidAt)}</Detail>
              <Detail label={t("payments.field.amount")}>
                {money(payment.reversal.amount, payment.reversal.currency)}
              </Detail>
              <Detail label={t("payments.detail.reversal")}>{open(payment.reversal.id)}</Detail>
            </DetailList>
          </Section>
        )}
      </Stack>
      <RefundDialog
        payment={refunding}
        onClose={() => {
          setRefunding(undefined);
        }}
        onDone={() => {
          setRefunding(undefined);
          changed();
        }}
      />
      <ReverseDialog
        payment={reversing}
        onClose={() => {
          setReversing(undefined);
        }}
        onDone={() => {
          setReversing(undefined);
          changed();
        }}
      />
    </Section>
  );
}
