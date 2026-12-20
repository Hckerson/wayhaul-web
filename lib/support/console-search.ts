import { endViewAsDtoSchema } from "@/lib/contract/schemas";
import { SUPPORT_CONSOLE, VIEW_AS } from "@/lib/support/constants";
import { ticketReferenceSchema } from "@/lib/validations/support-console";

type Search = Record<string, string | string[] | undefined>;

export const parseConsoleSearch = (search: Search) => {
    const ticket = ticketReferenceSchema.safeParse(search[SUPPORT_CONSOLE.ticketParam]);
    const ended = endViewAsDtoSchema.shape.cause.safeParse(search[VIEW_AS.endedParam]);
    return { ticket: ticket.success ? ticket.data : null, ended: ended.success ? ended.data : null };
};
