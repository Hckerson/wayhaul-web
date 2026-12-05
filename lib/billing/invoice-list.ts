import { appRoutes } from "@/lib/app-routes";
import { INVOICE_DATE_FIELDS, INVOICE_DUE, INVOICE_SORTS, INVOICE_STATUSES } from "@/lib/billing/constants";
import { invoiceDay } from "@/lib/billing/invoice-view";
import type { InvoiceBatchResultDto, InvoiceListItemDto, InvoiceOutcomeDto, LoadFacetsDto } from "@/lib/contract/schemas";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import type { AppliedFilter, InvoiceFilters, InvoiceListParams, InvoiceParam } from "@/lib/types";
import { csvLine } from "@/lib/utils/csv";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

type Search = Record<string, string | string[] | undefined>;

const CENTS = 100;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const { chips, tools, panel } = INVOICES_COPY;

export const NO_INVOICE_FILTERS: InvoiceFilters = { status: null, due: null, from: null, to: null, dateField: "due", load: "", carrier: null, sort: "due" };

const one = <T extends string>(value: string | string[] | undefined, allowed: readonly T[]) => allowed.find((candidate) => candidate === value) ?? null;
const text = (value: string | string[] | undefined) => (typeof value === "string" ? value.trim() : "");
const date = (value: string | string[] | undefined) => (typeof value === "string" && DATE.test(value) ? value : null);

export const parseInvoiceSearch = (search: Search): InvoiceFilters => ({
    status: one(search.status, INVOICE_STATUSES),
    due: one(search.due, INVOICE_DUE),
    from: date(search.from),
    to: date(search.to),
    dateField: one(search.dateField, INVOICE_DATE_FIELDS) ?? NO_INVOICE_FILTERS.dateField,
    load: text(search.load).toUpperCase(),
    carrier: text(search.carrier) || null,
    sort: one(search.sort, INVOICE_SORTS) ?? NO_INVOICE_FILTERS.sort,
});

export const invoiceParams = ({ status, due, from, to, dateField, load, carrier, sort }: InvoiceFilters): InvoiceListParams => ({
    status: status ?? undefined,
    due: due ?? undefined,
    from: from ?? undefined,
    to: to ?? undefined,
    dateField: from || to ? dateField : undefined,
    load: load || undefined,
    carrier: carrier ?? undefined,
    sort: sort === NO_INVOICE_FILTERS.sort ? undefined : sort,
});

export const invoiceSearch = (filters: InvoiceFilters) => queryString(invoiceParams(filters));

export const invoiceListHref = (filters: Partial<InvoiceFilters>) => `${appRoutes.invoices()}${invoiceSearch({ ...NO_INVOICE_FILTERS, ...filters })}`;

export const narrowedBy = (filters: InvoiceFilters) => appliedInvoiceFilters(filters, []).length > 0;

export const appliedInvoiceFilters = (filters: InvoiceFilters, carriers: LoadFacetsDto["carriers"]): AppliedFilter<InvoiceParam>[] => {
    const carrierName = carriers.find((carrier) => carrier.id === filters.carrier)?.name ?? filters.carrier;
    return [
        filters.status ? { id: "status", label: fillTemplate(chips.status, { value: tools.statuses[filters.status] }) } : null,
        filters.due ? { id: "due", label: fillTemplate(chips.due, { value: tools.dues[filters.due] }) } : null,
        filters.from || filters.to ? { id: "dates", label: fillTemplate(chips.dates, { field: panel.dateFields[filters.dateField], from: filters.from ?? "…", to: filters.to ?? "…" }) } : null,
        filters.load ? { id: "load", label: fillTemplate(chips.load, { value: filters.load }) } : null,
        carrierName ? { id: "carrier", label: fillTemplate(chips.carrier, { value: carrierName }) } : null,
    ].filter((entry): entry is AppliedFilter<InvoiceParam> => entry !== null);
};

const CLEARED: Record<InvoiceParam, Partial<InvoiceFilters>> = {
    status: { status: null },
    due: { due: null },
    dates: { from: null, to: null },
    load: { load: "" },
    carrier: { carrier: null },
};

export const withoutInvoiceFilter = (id: InvoiceParam) => CLEARED[id];

const dollars = (cents: number) => (cents / CENTS).toFixed(2);

export const invoicesCsv = (rows: readonly InvoiceListItemDto[]) =>
    [
        csvLine(INVOICES_COPY.bulk.columns),
        ...rows.map((row) =>
            csvLine([
                row.number,
                row.loadId,
                row.origin,
                row.destination,
                row.carrier?.name ?? "",
                invoiceDay(row.issuedAt),
                invoiceDay(row.dueAt),
                INVOICES_COPY.table.statuses[row.status].label,
                dollars(row.totalCents),
                dollars(row.paidCents),
                dollars(row.disputedCents),
                dollars(row.payableCents),
            ]),
        ),
    ].join("\n");

export const outcomeSummary = ({ outcomes }: InvoiceBatchResultDto) => {
    const count = (status: InvoiceOutcomeDto["status"]) => String(outcomes.filter((outcome) => outcome.status === status).length);
    return fillTemplate(INVOICES_COPY.batch.summary, { paid: count("paid"), failed: count("failed"), skipped: count("skipped") });
};

export const batchRefusal = ({ status, reason }: InvoiceBatchResultDto) =>
    status === "processed" ? null : fillTemplate(status === "declined" ? INVOICES_COPY.batch.declined : INVOICES_COPY.batch.verification, { reason: reason ?? "" });
