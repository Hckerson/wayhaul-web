import { z } from "zod";
import {
    invoiceBatchResultDtoSchema,
    invoiceDtoSchema,
    invoiceListPageDtoSchema,
    invoicePaymentItemDtoSchema,
    invoicePaymentRequestDtoSchema,
    invoicePaymentResultDtoSchema,
    organisationStandingDtoSchema,
    paymentMethodDtoSchema,
    payablesDtoSchema,
} from "@/lib/contract/schemas";
import { INVOICE_DATE_FIELDS, INVOICE_DUE, INVOICE_LIST, INVOICE_SORTS, INVOICE_STATUSES, PAYMENT_LIMITS } from "@/lib/billing/constants";
import { enveloped } from "@/lib/validations/freight";

export const standingEnvelopeSchema = enveloped(organisationStandingDtoSchema);
export const invoiceEnvelopeSchema = enveloped(invoiceDtoSchema);
export const paymentMethodsEnvelopeSchema = enveloped(z.array(paymentMethodDtoSchema));
export const paymentResultEnvelopeSchema = enveloped(invoicePaymentResultDtoSchema);

export const payInvoicesSchema = invoicePaymentRequestDtoSchema.extend({
    items: z.array(invoicePaymentItemDtoSchema.extend({ invoiceId: z.string().min(1).max(PAYMENT_LIMITS.idMax), amountCents: z.number().int().positive() })).min(1).max(PAYMENT_LIMITS.items),
    methodId: z.string().min(1).max(PAYMENT_LIMITS.idMax),
    idempotencyKey: z.string().min(1).max(PAYMENT_LIMITS.idMax),
});

const statusList = z
    .string()
    .transform((text) => text.split(",").filter(Boolean))
    .pipe(z.array(z.enum(INVOICE_STATUSES)));

export const invoiceListQuerySchema = z.object({
    cursor: z.string().regex(/^\d+$/).optional(),
    limit: z.coerce.number().int().min(1).max(INVOICE_LIST.maxPage).optional(),
    status: statusList.optional(),
    due: z.enum(INVOICE_DUE).optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    dateField: z.enum(INVOICE_DATE_FIELDS).optional(),
    load: z.string().trim().min(1).max(INVOICE_LIST.loadMax).optional(),
    carrier: z.string().trim().min(1).max(PAYMENT_LIMITS.idMax).optional(),
    sort: z.enum(INVOICE_SORTS).optional(),
});

export const invoicePageEnvelopeSchema = enveloped(invoiceListPageDtoSchema);
export const payablesEnvelopeSchema = enveloped(payablesDtoSchema);
export const batchResultEnvelopeSchema = enveloped(invoiceBatchResultDtoSchema);
