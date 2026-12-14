import { appRoutes } from "@/lib/app-routes";
import type { NotificationDto } from "@/lib/contract/schemas";
import { draftQuoteHref, QUOTE_EVENTS } from "@/lib/loads/custom-quote";
import { threadHref } from "@/lib/messaging/view";
import { EXCEPTION_PARAMS } from "@/lib/ops/constants";
import type { NotificationEvent } from "@/lib/types";
import { queryString } from "@/lib/utils/query-string";

const BOARD_EVENTS: readonly NotificationEvent[] = ["tenderOffered", "bidDeclined"];

const loadHref = (event: NotificationEvent, loadId: string, driver: boolean) => {
    if (QUOTE_EVENTS.includes(event)) return draftQuoteHref(loadId);
    if (driver) return appRoutes.driverTrip(loadId);
    if (BOARD_EVENTS.includes(event)) return appRoutes.bookLoad(loadId);
    return event === "bidReceived" ? appRoutes.bids(loadId) : appRoutes.load(loadId);
};

export const notificationHref = ({ event, loadId, threadId, exportId, amendmentId, approvalId, exceptionId, invoiceId }: NotificationDto, driver: boolean) => {
    if (threadId) return threadHref(threadId);
    if (amendmentId && loadId) return appRoutes.amendment(loadId, amendmentId);
    if (approvalId) return `${appRoutes.approvals()}${queryString({ request: approvalId })}`;
    if (exceptionId) return `${appRoutes.exceptions()}${queryString({ [EXCEPTION_PARAMS.exception]: exceptionId })}`;
    if (invoiceId) return appRoutes.invoice(invoiceId);
    if (event === "securityChanged") return appRoutes.settings();
    if (event === "complianceChanged") return appRoutes.carrierOnboarding();
    if (loadId) return loadHref(event, loadId, driver);
    return exportId ? `${appRoutes.shipments()}${queryString({ export: exportId })}` : null;
};
