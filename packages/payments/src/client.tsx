import { createContext, use } from "react";
import type { ReactNode } from "react";
import type { PaymentsClient } from "./api.ts";

const ClientContext = createContext<PaymentsClient | undefined>(undefined);

/** Thrown when a screen of the module is used without its client: a wiring mistake, never "no data". */
export class MissingClientError extends Error {
  constructor() {
    super("The Payments screens need a PaymentsClientProvider above them.");
    this.name = "MissingClientError";
  }
}

/** Gives the screens of the module the client of the backend (`createPaymentsClient`). */
export function PaymentsClientProvider(props: {
  readonly client: PaymentsClient;
  readonly children?: ReactNode;
}): ReactNode {
  return <ClientContext value={props.client}>{props.children}</ClientContext>;
}

/** The client of the nearest provider. */
export function useClient(): PaymentsClient {
  const client = use(ClientContext);
  if (client === undefined) {
    throw new MissingClientError();
  }
  return client;
}
