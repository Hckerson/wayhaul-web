import { nanoid } from "nanoid";
import { HTTP_STATUS } from "@/lib/constants";
import type { InvoiceBatchResultDto, InvoiceOutcomeDto, InvoicePaymentItemDto } from "@/lib/contract/schemas";
import { MOCK_INVOICING } from "@/lib/data/mocks/invoices";
import { FREIGHT_MESSAGES, withCaller, type MockCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { payableOf } from "@/lib/mocks/invoice-list";
import { payElsewhere, referenceOf, settle } from "@/lib/mocks/invoice-pay";
import { invoiceOf, paymentOf, recordPayment } from "@/lib/mocks/invoice-store";
import { invoiceLoad, methodsOf } from "@/lib/mocks/invoices";
import type { MockInvoicePayment, MockPaymentMethod } from "@/lib/types";
import { payInvoicesSchema } from "@/lib/validations/billing";

const { messages } = MOCK_INVOICING;
const holder = globalThis as typeof globalThis & { haulrBatchResults?: Map<string, InvoiceBatchResultDto> };
const batchResults = () => (holder.haulrBatchResults ??= new Map<string, InvoiceBatchResultDto>());

const outcomeOf = (caller: MockCaller, item: InvoicePaymentItemDto, method: MockPaymentMethod): InvoiceOutcomeDto => {
    const load = invoiceLoad(caller, item.invoiceId);
    const base = { invoiceId: item.invoiceId, loadId: load?.id ?? item.invoiceId.replace("INV-", "HL-"), amountCents: item.amountCents };
    if (!load) return { ...base, status: "failed", reason: "notFound" };
    if (load.id === MOCK_INVOICING.contested && load.status === "Invoiced") payElsewhere(load, methodsOf(caller.organisation).at(0) ?? method);
    const invoice = invoiceOf(load);
    if (invoice.status === "paid") return { ...base, status: "skipped", reason: "alreadyPaid" };
    if (invoice.version !== item.version || payableOf(invoice) !== item.amountCents) return { ...base, status: "skipped", reason: payableOf(invoice) === 0 ? "disputed" : "changed" };
    if (method.type === "card" && item.amountCents > MOCK_INVOICING.cardChargeLimitCents) return { ...base, status: "failed", reason: "cardLimit" };
    return { ...base, status: "paid", reason: null };
};

export const payInvoiceBatch = withCaller(({ path, body }, _params, caller) => {
    const input = payInvoicesSchema.safeParse(body);
    if (!input.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const remembered = batchResults().get(input.data.idempotencyKey);
    if (remembered) return ok(HTTP_STATUS.ok, remembered);

    const method = methodsOf(caller.organisation).find((candidate) => candidate.id === input.data.methodId);
    if (!method) return fail(HTTP_STATUS.unprocessable, messages.method, path);
    if (method.outage) return fail(HTTP_STATUS.serviceUnavailable, messages.outage, path);
    const refusal = method.status === "pendingVerification" ? "verificationRequired" : method.status === "failed" ? "declined" : null;
    if (refusal) {
        const refused: InvoiceBatchResultDto = { status: refusal, reason: refusal === "declined" ? messages.failed : messages.verification, payment: null, paidCents: 0, outcomes: [] };
        batchResults().set(input.data.idempotencyKey, refused);
        return ok(HTTP_STATUS.ok, refused);
    }

    const outcomes = input.data.items.map((item) => outcomeOf(caller, item, method));
    const paid = outcomes.filter((outcome) => outcome.status === "paid");
    const paidCents = paid.reduce((sum, outcome) => sum + outcome.amountCents, 0);
    const now = new Date().getTime();
    const payment: MockInvoicePayment | null = paid.length
        ? {
              id: `pay_${nanoid()}`,
              reference: referenceOf(),
              invoiceIds: paid.map((outcome) => outcome.invoiceId),
              amounts: Object.fromEntries(paid.map((outcome) => [outcome.invoiceId, outcome.amountCents])),
              methodId: method.id,
              methodLabel: `${method.label} ••${method.last4}`,
              methodType: method.type,
              paidAt: now,
              paidByName: caller.user.name,
              idempotencyKey: input.data.idempotencyKey,
          }
        : null;
    if (payment) {
        recordPayment(payment);
        paid.forEach(({ invoiceId }) => {
            const load = invoiceLoad(caller, invoiceId);
            if (load) settle(load, caller, caller.user.name, now);
        });
    }
    const result: InvoiceBatchResultDto = {
        status: "processed",
        reason: null,
        payment: payment ? { ...paymentOf(payment, payment.invoiceIds[0]), amountCents: paidCents } : null,
        paidCents,
        outcomes,
    };
    batchResults().set(input.data.idempotencyKey, result);
    return ok(HTTP_STATUS.ok, result);
});
