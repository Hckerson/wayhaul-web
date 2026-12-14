import { appRoutes } from "@/lib/app-routes";
import { ATTENTION } from "@/lib/attention/constants";
import { invoiceListHref } from "@/lib/billing/invoice-list";
import { TIME_MS } from "@/lib/constants";
import type { AttentionItemDto } from "@/lib/contract/schemas";
import { shortMoment } from "@/lib/loads/shipments";
import { EXCEPTION_PARAMS, QUOTE_PARAMS } from "@/lib/ops/constants";
import { UI_LOCALE } from "@/lib/ui/constants";
import { zoneLabel } from "@/lib/utils/date-value";
import { queryString } from "@/lib/utils/query-string";

const day = new Intl.DateTimeFormat(UI_LOCALE, { weekday: "short", day: "numeric", month: "short" });

export const attentionHref = ({ type, subjectId, deadline, amendmentId, approvalId, exceptionId }: Pick<AttentionItemDto, "type" | "subjectId" | "deadline" | "amendmentId" | "approvalId" | "exceptionId">) => {
    if (exceptionId) return `${appRoutes.exceptions()}${queryString({ [EXCEPTION_PARAMS.exception]: exceptionId })}`;
    if (type === "quoteAwaiting") return `${appRoutes.quoteDesk()}${queryString({ [QUOTE_PARAMS.request]: subjectId })}`;
    if ((type === "approvalAwaiting" || type === "approvalRequested") && approvalId) return `${appRoutes.approvals()}${queryString({ request: approvalId })}`;
    if (type === "amendmentAwaiting" && amendmentId) return appRoutes.amendment(subjectId, amendmentId);
    if (type === "invoiceDue") return invoiceListHref({ due: deadline && Date.parse(deadline) < new Date().getTime() ? "overdue" : "week" });
    if (type === "tenderAwaiting") return appRoutes.bookLoad(subjectId);
    return type === "documentExpiring" ? null : appRoutes.load(subjectId);
};

export const dueText = (deadline: string, timeZone: string | null) =>
    timeZone ? `${shortMoment(deadline, timeZone)} ${zoneLabel(timeZone)}` : day.format(Date.parse(deadline));

export const dueSoon = (deadline: string, now: number) => Date.parse(deadline) - now <= ATTENTION.countdownMinutes * TIME_MS.minute;
