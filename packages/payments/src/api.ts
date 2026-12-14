import { createClientFor } from "@eolent/api-client";
import type { ClientOf, ClientOptions } from "@eolent/api-client";
import type { FilterableProperties } from "./generated/filterable.ts";
import type { SortableProperties } from "./generated/sortable.ts";
import type { components, operations, paths } from "./generated/schema.ts";

/** The client of a backend with the Payments module: typed from `openapi/payments.v1.json`, the golden description of eolent-payments-dotnet at the same version. */
export type PaymentsClient = ClientOf<paths, FilterableProperties, SortableProperties>;

/** Creates the client of a backend with the Payments module; the options are those of `createClient` of `@eolent/api-client`. */
export function createPaymentsClient(options: ClientOptions): PaymentsClient {
  return createClientFor<paths, FilterableProperties, SortableProperties>(options);
}

export type {
  components as PaymentsComponents,
  FilterableProperties as PaymentsFilterableProperties,
  SortableProperties as PaymentsSortableProperties,
  operations as PaymentsOperations,
  paths as PaymentsPaths,
};
