import { can } from "@/lib/auth/capabilities";
import { INVOICE_LIST, INVOICED_STATUSES } from "@/lib/billing/constants";
import { HTTP_STATUS, TIME_MS } from "@/lib/constants";
import type { InvoiceDto, InvoiceListItemDto, PayablesBucketDto } from "@/lib/contract/schemas";
import { MOCK_INVOICING } from "@/lib/data/mocks/invoices";
import { CURRENCY } from "@/lib/loads/constants";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { invoiceOf } from "@/lib/mocks/invoice-store";
import type { InvoiceListQuery, InvoiceSort } from "@/lib/types";
import { queryOf } from "@/lib/validations/freight";
import { invoiceListQuerySchema } from "@/lib/validations/billing";

export const payableOf = ({ balanceCents, disputedCents }: Pick<InvoiceDto, "balanceCents" | "disputedCents">) => Math.max(0, balanceCents - disputedCents);

const overdue = (invoice: InvoiceDto, now: number) => invoice.status === "open" && Date.parse(invoice.dueAt) < now;

const dueSoon = (invoice: InvoiceDto, now: number) =>
    invoice.status === "open" && !overdue(invoice, now) && Date.parse(invoice.dueAt) - now <= INVOICE_LIST.dueSoonDays * TIME_MS.day;

export const toListItem = (invoice: InvoiceDto, now: number): InvoiceListItemDto => ({
    id: invoice.id,
    number: invoice.number,
    loadId: invoice.loadId,
    status: invoice.status,
    carrier: invoice.carrier,
    origin: invoice.lane.origin,
    destination: invoice.lane.destination,
    issuedAt: invoice.issuedAt,
    dueAt: invoice.dueAt,
    overdue: overdue(invoice, now),
    currency: invoice.currency,
    totalCents: invoice.totalCents,
    paidCents: invoice.paidCents,
    disputedCents: invoice.disputedCents,
    balanceCents: invoice.balanceCents,
    payableCents: payableOf(invoice),
    version: invoice.version,
});

const invoicesOf = (caller: MockCaller) =>
    can(caller.user.roles, "readInvoices")
        ? [...freightStore().loads.values()].filter((load) => (caller.staff || load.shipper === caller.organisation) && INVOICED_STATUSES.includes(load.status)).map(invoiceOf)
        : [];

const KEYS = {
    due: (invoice: InvoiceDto) => Date.parse(invoice.dueAt),
    issued: (invoice: InvoiceDto) => Date.parse(invoice.issuedAt),
    amount: (invoice: InvoiceDto) => invoice.totalCents,
} as const;

const SORTS: Record<InvoiceSort, readonly [keyof typeof KEYS, number]> = {
    due: ["due", 1],
    "-due": ["due", -1],
    issued: ["issued", 1],
    "-issued": ["issued", -1],
    amount: ["amount", 1],
    "-amount": ["amount", -1],
};

const matches = (invoice: InvoiceDto, { status, due, from, to, dateField, load, carrier }: InvoiceListQuery, now: number) => {
    const day = (dateField === "issued" ? invoice.issuedAt : invoice.dueAt).slice(0, 10);
    return (
        (!status?.length || status.includes(invoice.status)) &&
        (due !== "overdue" || overdue(invoice, now)) &&
        (due !== "week" || dueSoon(invoice, now)) &&
        (!from || day >= from) &&
        (!to || day <= to) &&
        (!load || invoice.loadId.startsWith(load.toUpperCase())) &&
        (!carrier || invoice.carrier?.id === carrier)
    );
};

export const listInvoices = withCaller(({ path }, _params, caller) => {
    const query = invoiceListQuerySchema.safeParse(queryOf(path));
    if (!query.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const now = new Date().getTime();
    const { sort = "due", cursor, limit = INVOICE_LIST.pageSize } = query.data;
    const [field, direction] = SORTS[sort];
    const key = KEYS[field];
    const shown = invoicesOf(caller)
        .filter((invoice) => matches(invoice, query.data, now))
        .sort((first, second) => direction * (key(first) - key(second)) || first.id.localeCompare(second.id));
    const start = Number(cursor ?? 0);
    const items = shown.slice(start, start + limit).map((invoice) => toListItem(invoice, now));
    const next = start + limit < shown.length ? String(start + limit) : null;
    return ok(HTTP_STATUS.ok, { items, nextCursor: next, total: shown.length });
});

const bucket = (invoices: readonly InvoiceDto[], amount: (invoice: InvoiceDto) => number): PayablesBucketDto => ({
    amountCents: invoices.reduce((sum, invoice) => sum + amount(invoice), 0),
    count: invoices.length,
});

export const invoiceSummary = withCaller((_request, _params, caller) => {
    const now = new Date().getTime();
    const invoices = invoicesOf(caller);
    const unpaid = invoices.filter((invoice) => invoice.status !== "paid");
    const outstanding = bucket(invoices.filter((invoice) => invoice.status === "open"), (invoice) => invoice.balanceCents);
    return ok(HTTP_STATUS.ok, {
        currency: CURRENCY,
        invoiced: invoices.length,
        outstanding,
        dueSoon: bucket(invoices.filter((invoice) => dueSoon(invoice, now)), payableOf),
        overdue: bucket(invoices.filter((invoice) => overdue(invoice, now)), payableOf),
        disputed: bucket(invoices.filter((invoice) => invoice.status === "disputed"), (invoice) => invoice.disputedCents),
        creditLimitCents: MOCK_INVOICING.creditLimitCents,
        creditUsedCents: unpaid.reduce((sum, invoice) => sum + invoice.balanceCents, 0),
    });
});
