import type { z } from "zod";
import type { InvoiceDto, StandingBlockerDto } from "@/lib/contract/schemas";
import type { INVOICE_DATE_FIELDS, INVOICE_DUE, INVOICE_SORTS } from "@/lib/billing/constants";
import type { routes } from "@/lib/contract/routes";
import type { invoiceListQuerySchema } from "@/lib/validations/billing";

export type StandingCapability = StandingBlockerDto["capabilities"][number];
export type StandingFix = NonNullable<StandingBlockerDto["fix"]>;
export type InvoiceStatus = InvoiceDto["status"];

export type InvoiceListQuery = z.infer<typeof invoiceListQuerySchema>;

export type InvoiceSort = (typeof INVOICE_SORTS)[number];

export type InvoiceDue = (typeof INVOICE_DUE)[number];

export type InvoiceDateField = (typeof INVOICE_DATE_FIELDS)[number];

export type InvoiceListParams = NonNullable<Parameters<typeof routes.invoicesFindAll>[0]>;

export type InvoiceParam = "status" | "due" | "dates" | "load" | "carrier";

export interface InvoiceFilters {
    status: InvoiceStatus | null;
    due: InvoiceDue | null;
    from: string | null;
    to: string | null;
    dateField: InvoiceDateField;
    load: string;
    carrier: string | null;
    sort: InvoiceSort;
}

export interface MockStandingSeed extends Pick<StandingBlockerDto, "type" | "severity" | "capabilities" | "fix"> {
    inDays?: number;
}

export interface MockPaymentMethod {
    id: string;
    organisation: string;
    type: "ach" | "card";
    label: string;
    last4: string;
    brand: string | null;
    status: "verified" | "pendingVerification" | "failed";
    isDefault: boolean;
    outage?: boolean;
}

export interface MockInvoicePayment {
    id: string;
    reference: string;
    invoiceIds: string[];
    amounts: Record<string, number>;
    methodId: string;
    methodLabel: string;
    methodType: "ach" | "card";
    paidAt: number;
    paidByName: string;
    idempotencyKey: string | null;
}
