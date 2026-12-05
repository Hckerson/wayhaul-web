import { TIME_MS } from "@/lib/constants";
import type { LoadStatus, StandingFix } from "@/lib/types";

export const STANDING = {
    staleMs: TIME_MS.minute,
    dismissKey: "haulr.standing.dismissed",
    seenKey: "haulr.standing.seen",
} as const;

export const BUILT_FIXES: Partial<Record<StandingFix, string>> = {};

export const INVOICED_STATUSES: readonly LoadStatus[] = ["Invoiced", "Paid", "Closed", "Disputed"];

export const invoiceIdOf = (loadId: string) => `INV-${loadId.replace(/^HL-/, "")}`;

export const PAYMENT_LIMITS = { items: 100, idMax: 64, slowMs: 30 * TIME_MS.second } as const;

export const INVOICE_LIST = { pageSize: 50, maxPage: 200, dueSoonDays: 7, loadMax: 16 } as const;

export const INVOICE_STATUSES = ["open", "paid", "disputed"] as const;

export const INVOICE_DUE = ["overdue", "week"] as const;

export const INVOICE_DATE_FIELDS = ["due", "issued"] as const;

export const INVOICE_SORTS = ["due", "-due", "issued", "-issued", "amount", "-amount"] as const;
