import { getLocalTimeZone, today } from "@internationalized/date";
import { invoiceListHref } from "@/lib/billing/invoice-list";
import type { MetricDto } from "@/lib/contract/schemas";
import { AGING_BUCKETS } from "@/lib/finance/constants";

const daysAgo = (days: number | null) => (days === null ? null : today(getLocalTimeZone()).subtract({ days }).toString());

export const agingHref = (id: MetricDto["id"]) => {
    const bucket = AGING_BUCKETS.find((candidate) => candidate.id === id);
    return bucket ? invoiceListHref({ status: "open", dateField: "due", from: daysAgo(bucket.to), to: daysAgo(bucket.from) }) : undefined;
};
