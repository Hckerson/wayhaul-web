import { useMutation, useQueryClient } from "@tanstack/react-query";
import { addTicketNote } from "@/lib/actions/add-ticket-note";
import { claimNextTicket } from "@/lib/actions/claim-next-ticket";
import { claimTicket } from "@/lib/actions/claim-ticket";
import { handOffTicket } from "@/lib/actions/hand-off-ticket";
import { linkRequester } from "@/lib/actions/link-requester";
import { releaseTicket } from "@/lib/actions/release-ticket";
import { setTicketStatus } from "@/lib/actions/set-ticket-status";
import type { HandOffTicketDto, TicketDto, TicketStatusChangeDto } from "@/lib/contract/schemas";
import { messageKeys } from "@/lib/hooks/use-messages";
import { ticketKeys } from "@/lib/hooks/use-tickets";
import { unwrap } from "@/lib/utils/action-result";

const useSettle = () => {
    const client = useQueryClient();
    return (ticket: TicketDto) => {
        client.setQueryData(ticketKeys.ticket(ticket.reference), ticket);
        void client.invalidateQueries({ queryKey: ticketKeys.queues() });
        void client.invalidateQueries({ queryKey: ticketKeys.requesterContext(ticket.reference) });
    };
};

export const useTicketActions = (reference: string) => {
    const settle = useSettle();
    const client = useQueryClient();
    return {
        claim: useMutation({ mutationFn: async (version: number) => unwrap(await claimTicket(reference, version)), onSuccess: settle }),
        release: useMutation({ mutationFn: async (version: number) => unwrap(await releaseTicket(reference, version)), onSuccess: settle }),
        handOff: useMutation({ mutationFn: async (input: HandOffTicketDto) => unwrap(await handOffTicket(reference, input)), onSuccess: settle }),
        status: useMutation({ mutationFn: async (input: TicketStatusChangeDto) => unwrap(await setTicketStatus(reference, input)), onSuccess: settle }),
        note: useMutation({
            mutationFn: async ({ clientId, body }: { clientId: string; body: string }) => unwrap(await addTicketNote(reference, { clientId, body })),
            onSuccess: (message) => void client.invalidateQueries({ queryKey: messageKeys.list(message.threadId) }),
        }),
        link: useMutation({
            mutationFn: async (query: string) => unwrap(await linkRequester(reference, query)),
            onSuccess: (context) => {
                client.setQueryData(ticketKeys.requesterContext(reference), context);
                void client.invalidateQueries({ queryKey: ticketKeys.queues() });
            },
        }),
    };
};

export const useClaimNextTicket = () => {
    const settle = useSettle();
    return useMutation({ mutationFn: async () => unwrap(await claimNextTicket()), onSuccess: settle });
};
