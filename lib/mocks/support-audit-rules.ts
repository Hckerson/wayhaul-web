import { routes } from "@/lib/contract/routes";
import type { AuditEntryDto } from "@/lib/contract/schemas";

const id = ":id";
const ticket = (action: AuditEntryDto["action"]) => ({ action, target: "ticket" });

export const SUPPORT_AUDIT_RULES = {
    [`POST ${routes.supportClaimNext()}`]: ticket("ticket.assigned"),
    [`POST ${routes.supportClaim(id)}`]: ticket("ticket.assigned"),
    [`POST ${routes.supportRelease(id)}`]: ticket("ticket.assigned"),
    [`POST ${routes.supportHandOff(id)}`]: ticket("ticket.handed_off"),
    [`POST ${routes.supportSetStatus(id)}`]: ticket("ticket.status_changed"),
    [`POST ${routes.supportAddNote(id)}`]: ticket("record.changed"),
    [`POST ${routes.supportLinkRequester(id)}`]: ticket("record.changed"),
};
