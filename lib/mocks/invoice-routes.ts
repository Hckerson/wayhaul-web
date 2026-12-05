import { routes } from "@/lib/contract/routes";
import { pathOf } from "@/lib/mocks/match-route";
import { payInvoiceBatch } from "@/lib/mocks/invoice-batch";
import { invoiceSummary, listInvoices } from "@/lib/mocks/invoice-list";
import type { MockHandler } from "@/lib/types";

export const INVOICE_HANDLERS: Record<string, MockHandler> = {
    [`GET ${pathOf(routes.invoicesFindAll())}`]: listInvoices,
    [`GET ${routes.invoicesSummary()}`]: invoiceSummary,
    [`POST ${routes.invoicesPayBatch()}`]: payInvoiceBatch,
};
