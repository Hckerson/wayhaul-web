import type { ApprovalDecisionResultDto, ApprovalLaneDto, ApprovalRequestDto } from "@/lib/contract/schemas";
import { APPROVALS_COPY } from "@/lib/data/approvals/copy";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

const PERCENT = 100;

export const outcomeMessage = ({ request, outcome }: ApprovalDecisionResultDto) =>
    fillTemplate(APPROVALS_COPY.outcomes[outcome], { load: request.loadId, carrier: request.subject.carrier?.name ?? "" });

export const overLimitText = ({ amount, limitCents }: Pick<ApprovalRequestDto, "amount" | "limitCents">) => {
    const limit = formatMoney(limitCents, amount.currency);
    return amount.totalCents > limitCents
        ? fillTemplate(APPROVALS_COPY.over, { amount: formatMoney(amount.totalCents - limitCents, amount.currency), limit })
        : fillTemplate(APPROVALS_COPY.within, { limit });
};

export const laneComparison = (amountCents: number, lane: ApprovalLaneDto) => {
    const { lane: copy } = APPROVALS_COPY;
    const days = String(lane.periodDays);
    if (lane.medianCents === null || lane.minCents === null || lane.maxCents === null) return { headline: fillTemplate(copy.none, { days }), range: null };
    const median = formatMoney(lane.medianCents, lane.currency);
    const percent = Math.round((Math.abs(amountCents - lane.medianCents) / lane.medianCents) * PERCENT);
    const headline = percent === 0 ? fillTemplate(copy.same, { days, median }) : fillTemplate(amountCents > lane.medianCents ? copy.above : copy.below, { days, median, percent: String(percent) });
    const range = fillTemplate(copy.range, { min: formatMoney(lane.minCents, lane.currency), max: formatMoney(lane.maxCents, lane.currency), count: pluralize(lane.sample, copy.loads) });
    return { headline, range };
};
