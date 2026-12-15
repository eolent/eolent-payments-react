import { useCallback } from "react";
import { useCulture } from "@eolent/shell";

/** A date and time written for the reader's culture (`2026-12-11T09:30:00Z` as `Dec 11, 2026, 9:30 AM`); a value that is not a date is returned as it is, and none is an empty text. */
export function useDateTime(): (value: string | null | undefined) => string {
  const culture = useCulture();
  return useCallback(
    (value) => {
      if (value === null || value === undefined) {
        return "";
      }
      const time = new Date(value);
      return Number.isNaN(time.getTime())
        ? value
        : new Intl.DateTimeFormat(culture, { dateStyle: "medium", timeStyle: "short" }).format(time);
    },
    [culture],
  );
}

/**
 * An amount with its currency for the reader's culture. The amounts come from the backend and are never computed here: the screens show them (a refund and the reversal of a payment are negative), and an
 * unknown currency code is written after the number rather than refused.
 */
export function useMoney(): (amount: number, currency: string) => string {
  const culture = useCulture();
  return useCallback(
    (amount, currency) => {
      try {
        return new Intl.NumberFormat(culture, { style: "currency", currency }).format(amount);
      } catch {
        return `${new Intl.NumberFormat(culture, { minimumFractionDigits: 2 }).format(amount)} ${currency}`;
      }
    },
    [culture],
  );
}

const two = (value: number): string => String(value).padStart(2, "0");

/** The value of a date-time field (`2026-12-11T09:30`, local time, to the minute) for a moment; the form starts at now. */
export function localDateTime(moment: Date): string {
  return `${String(moment.getFullYear())}-${two(moment.getMonth() + 1)}-${two(moment.getDate())}T${two(moment.getHours())}:${two(moment.getMinutes())}`;
}

/** The instant a date-time field holds, as the ISO text the API takes; text that is not a date-time is returned as it is, so that the backend refuses it with its own message. */
export function isoOf(local: string): string {
  const moment = new Date(local);
  return Number.isNaN(moment.getTime()) ? local : moment.toISOString();
}
