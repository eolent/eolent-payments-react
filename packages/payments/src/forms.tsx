import { useState } from "react";
import type { ReactNode } from "react";
import { ProblemAlert, useT } from "@eolent/shell";
import { useChange } from "@eolent/shell/data";
import { Fields, FormActions, useValidation } from "@eolent/shell/forms";
import type { FieldSpec, Values } from "@eolent/shell/forms";
import { Button, Dialog, Stack, Text } from "@eolent/ui";
import { useClient } from "./client.tsx";
import { isoOf, localDateTime } from "./format.ts";
import { channels, methods, methodsWithDefaultChannel } from "./types.ts";
import type { PaymentResponse, RecordPaymentBody, RefundBody, ReverseBody } from "./types.ts";

/** An amount typed in a form: a number with a point or a comma, which the field's own check has already accepted; text that is not a number is returned as `null` and never sent. */
export function amountOf(text: string | undefined): number | null {
  const value = Number((text ?? "").trim().replace(",", "."));
  return (text ?? "").trim() === "" || Number.isNaN(value) ? null : value;
}

const textOrNull = (text: string | undefined): string | null => {
  const value = (text ?? "").trim();
  return value === "" ? null : value;
};

/** The channel as the screens ask for it, in words a person understands (PRD H3): paid on the spot, paid remotely, or collected by the post. */
function channelSpec(t: (key: string) => string, method: string | undefined): FieldSpec {
  const usual = methodsWithDefaultChannel.has(method ?? "");
  return {
    name: "channel",
    label: t("payments.field.channel"),
    type: "select",
    help: t("payments.channel.help"),
    required: !usual,
    // The first, empty option: "as usual" for a method that has a default, "choose" for one that has none (the select would show the first channel as if it were chosen).
    options: [
      { value: "", label: usual ? t("payments.channel.usual") : t("payments.choose") },
      ...channels.map((channel) => ({ value: channel, label: t(`payments.channel.${channel}`) })),
    ],
  };
}

const methodSpec = (t: (key: string) => string): FieldSpec => ({
  name: "method",
  label: t("payments.field.method"),
  type: "select",
  required: true,
  options: [
    { value: "", label: t("payments.choose") },
    ...methods.map((method) => ({ value: method, label: t(`payments.method.${method}`) })),
  ],
});

const extraSpecs = (t: (key: string) => string): readonly FieldSpec[] => [
  { name: "locationCode", label: t("payments.field.location"), maxLength: 50 },
  { name: "registerCode", label: t("payments.field.register"), maxLength: 50 },
  { name: "receiptNumber", label: t("payments.field.receipt"), maxLength: 100 },
  { name: "note", label: t("payments.field.note"), type: "textarea", maxLength: 500 },
];

/** What a form of this module asks the person for, and what it sends. `send` runs only when the values passed the checks on the screen. */
function PaymentForm(props: {
  readonly prefix: string;
  readonly specsFor: (values: Values) => readonly FieldSpec[];
  readonly initial: Values;
  readonly submitLabel: string;
  readonly send: (values: Values, key: string) => Promise<unknown>;
  readonly success: string;
  readonly done: () => void;
  readonly cancel: () => void;
}): ReactNode {
  const t = useT();
  const change = useChange();
  const [values, setValues] = useState<Values>(props.initial);
  const [channelError, setChannelError] = useState<string | undefined>(undefined);
  const specs = props.specsFor(values);
  const validation = useValidation(specs);
  const channelMissing = (next: Values): boolean =>
    specs.some((spec) => spec.name === "channel" && spec.required === true) && (next.channel ?? "") === "";
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const valid = validation.check(values);
        const missing = channelMissing(values);
        setChannelError(missing ? t("payments.channel.required") : undefined);
        if (!valid || missing) {
          return;
        }
        void change
          .run((key) => props.send(values, key).then(() => true as const), {
            create: true,
            success: props.success,
          })
          .then((sent) => {
            if (sent === true) {
              props.done();
            }
          });
      }}
    >
      <Stack>
        <Fields
          prefix={props.prefix}
          specs={specs}
          values={values}
          errors={{
            ...validation.errors,
            ...(channelError === undefined ? {} : { channel: channelError }),
            ...change.fields,
          }}
          disabled={change.pending}
          onChange={(name, value) => {
            const next = { ...values, [name]: value };
            setValues(next);
            validation.edit(name, next);
            if (name === "channel" || name === "method") {
              setChannelError(undefined);
            }
          }}
        />
        {change.problem === undefined ? null : <ProblemAlert problem={change.problem} />}
        <FormActions>
          <Button variant="outline" onClick={props.cancel}>
            {t("payments.cancel")}
          </Button>
          <Button type="submit" disabled={change.pending}>
            {props.submitLabel}
          </Button>
        </FormActions>
      </Stack>
    </form>
  );
}

/**
 * The form that records a payment (`POST /api/v1/payments`, PRD R1 to R4): the seller, the method, where the payer was (asked in words whenever the method has no usual answer, PRD H1 and H3), when it was paid, the
 * amount and the currency, and optionally the invoice, the amount in the accounting currency and the shop's codes. One `Idempotency-Key` serves every retry of one recording (R4). `onRecorded` runs after it succeeded.
 */
export function RecordPaymentDialog(props: {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly onRecorded: () => void;
}): ReactNode {
  const t = useT();
  return (
    <Dialog open={props.open} title={t("payments.record.title")} onClose={props.onClose}>
      {props.open ? <RecordPaymentForm onRecorded={props.onRecorded} onCancel={props.onClose} /> : null}
    </Dialog>
  );
}

function RecordPaymentForm(props: {
  readonly onRecorded: () => void;
  readonly onCancel: () => void;
}): ReactNode {
  const t = useT();
  const client = useClient();
  return (
    <PaymentForm
      prefix="record-payment"
      initial={{ paidAt: localDateTime(new Date()) }}
      specsFor={(values) => [
        { name: "sellerId", label: t("payments.field.sellerId"), required: true, format: "guid" },
        {
          name: "invoiceId",
          label: t("payments.field.invoiceId"),
          help: t("payments.record.invoiceHelp"),
          format: "guid",
        },
        methodSpec(t),
        channelSpec(t, values.method),
        { name: "paidAt", label: t("payments.field.paidAt"), type: "datetime", required: true },
        {
          name: "amount",
          label: t("payments.field.amount"),
          type: "decimal",
          required: true,
          help: t("payments.record.amountHelp"),
        },
        { name: "currency", label: t("payments.field.currency"), required: true, maxLength: 3 },
        {
          name: "accountingAmount",
          label: t("payments.field.accountingAmount"),
          type: "decimal",
          help: t("payments.record.accountingHelp"),
        },
        ...extraSpecs(t),
      ]}
      submitLabel={t("payments.record.create")}
      success={t("payments.record.done")}
      send={(values, key) => {
        const body: RecordPaymentBody = {
          sellerId: (values.sellerId ?? "").trim(),
          invoiceId: textOrNull(values.invoiceId),
          method: values.method ?? "",
          channel: textOrNull(values.channel),
          paidAt: isoOf(values.paidAt ?? ""),
          amount: amountOf(values.amount),
          currency: (values.currency ?? "").trim().toUpperCase(),
          accountingAmount: amountOf(values.accountingAmount),
          locationCode: textOrNull(values.locationCode),
          registerCode: textOrNull(values.registerCode),
          receiptNumber: textOrNull(values.receiptNumber),
          note: textOrNull(values.note),
        };
        return client.post("/api/v1/payments", { body, headers: { "Idempotency-Key": key } });
      }}
      done={props.onRecorded}
      cancel={props.onCancel}
    />
  );
}

/**
 * The form that refunds a payment (`POST /api/v1/payments/{paymentId}/refunds`, PRD P3): its own method, channel and time, and the amount to give back, which the backend limits to what was paid less the earlier
 * refunds that were not reversed. The currency, the invoice and the seller are the payment's.
 */
export function RefundDialog(props: {
  readonly payment: PaymentResponse | undefined;
  readonly onClose: () => void;
  readonly onDone: () => void;
}): ReactNode {
  const t = useT();
  const { payment } = props;
  return (
    <Dialog open={payment !== undefined} title={t("payments.refund.title")} onClose={props.onClose}>
      {payment === undefined ? null : (
        <RefundForm key={payment.id} payment={payment} onDone={props.onDone} onCancel={props.onClose} />
      )}
    </Dialog>
  );
}

function RefundForm(props: {
  readonly payment: PaymentResponse;
  readonly onDone: () => void;
  readonly onCancel: () => void;
}): ReactNode {
  const t = useT();
  const client = useClient();
  const { payment } = props;
  return (
    <PaymentForm
      prefix="refund-payment"
      initial={{ paidAt: localDateTime(new Date()), method: payment.method }}
      specsFor={(values) => [
        methodSpec(t),
        channelSpec(t, values.method),
        { name: "paidAt", label: t("payments.field.paidAt"), type: "datetime", required: true },
        {
          name: "amount",
          label: t("payments.field.amount"),
          type: "decimal",
          required: true,
          help: t("payments.refund.help"),
        },
        ...extraSpecs(t),
      ]}
      submitLabel={t("payments.refund.create")}
      success={t("payments.refund.done")}
      send={(values, key) => {
        const body: RefundBody = {
          method: values.method ?? "",
          channel: textOrNull(values.channel),
          paidAt: isoOf(values.paidAt ?? ""),
          amount: amountOf(values.amount),
          locationCode: textOrNull(values.locationCode),
          registerCode: textOrNull(values.registerCode),
          receiptNumber: textOrNull(values.receiptNumber),
          note: textOrNull(values.note),
        };
        return client.post("/api/v1/payments/{paymentId}/refunds", {
          path: { paymentId: payment.id },
          body,
          headers: { "Idempotency-Key": key },
        });
      }}
      done={props.onDone}
      cancel={props.onCancel}
    />
  );
}

/**
 * The form that reverses a payment or a refund (`POST /api/v1/payments/{paymentId}/actions/reverse`, PRD P2): the time of the correction and a note. A reversal cancels the whole record and takes its method, channel,
 * location and register, so nothing else is asked.
 */
export function ReverseDialog(props: {
  readonly payment: PaymentResponse | undefined;
  readonly onClose: () => void;
  readonly onDone: () => void;
}): ReactNode {
  const t = useT();
  const { payment } = props;
  return (
    <Dialog open={payment !== undefined} title={t("payments.reverse.title")} onClose={props.onClose}>
      {payment === undefined ? null : (
        <ReverseForm key={payment.id} payment={payment} onDone={props.onDone} onCancel={props.onClose} />
      )}
    </Dialog>
  );
}

function ReverseForm(props: {
  readonly payment: PaymentResponse;
  readonly onDone: () => void;
  readonly onCancel: () => void;
}): ReactNode {
  const t = useT();
  const client = useClient();
  const { payment } = props;
  return (
    <Stack>
      <Text>{t("payments.reverse.detail")}</Text>
      <PaymentForm
        prefix="reverse-payment"
        initial={{ paidAt: localDateTime(new Date()) }}
        specsFor={() => [
          { name: "paidAt", label: t("payments.field.paidAt"), type: "datetime", required: true },
          { name: "note", label: t("payments.field.note"), type: "textarea", maxLength: 500 },
        ]}
        submitLabel={t("payments.reverse.create")}
        success={t("payments.reverse.done")}
        send={(values, key) => {
          const body: ReverseBody = { paidAt: isoOf(values.paidAt ?? ""), note: textOrNull(values.note) };
          return client.post("/api/v1/payments/{paymentId}/actions/reverse", {
            path: { paymentId: payment.id },
            body,
            headers: { "Idempotency-Key": key },
          });
        }}
        done={props.onDone}
        cancel={props.onCancel}
      />
    </Stack>
  );
}
