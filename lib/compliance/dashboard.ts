import { formatDistanceStrict } from "date-fns";
import type { VettingQueueItemDto } from "@/lib/contract/schemas";
import { COMPLIANCE_DASHBOARD_COPY } from "@/lib/data/compliance/dashboard-copy";
import type { VettingQueueStatus } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";
import { vettingTime } from "@/lib/compliance/view";

const copy = COMPLIANCE_DASHBOARD_COPY.queue;

export const QUEUE_FILTERS: readonly VettingQueueStatus[] = ["open", "PendingReview", "InfoRequested", "Suspended"];

export const ageOf = (iso: string, now: number) => formatDistanceStrict(Date.parse(iso), now);

export const slaText = ({ sla, dueAt }: VettingQueueItemDto, now: number) => {
    if (!dueAt) return null;
    if (sla === "breached") return fillTemplate(copy.breached, { age: ageOf(dueAt, now) });
    return fillTemplate(copy.due, { date: vettingTime(dueAt) });
};

export const flagsOf = ({ openSignals, approvalBlock }: VettingQueueItemDto) => [...(openSignals ? [pluralize(openSignals, copy.flags.signals)] : []), ...(approvalBlock ? [copy.flags.blocked] : [])];
