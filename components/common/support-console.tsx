"use client";
import { useEffect, useState } from "react";
import RequesterContext from "@/components/common/requester-context";
import TicketQueue from "@/components/common/ticket-queue";
import TicketWorkspace from "@/components/common/ticket-workspace";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { EndViewAsDto } from "@/lib/contract/schemas";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { useClaimNextTicket } from "@/lib/hooks/use-ticket-actions";
import { consoleHref } from "@/lib/hooks/use-view-as-session";
import { appRoutes } from "@/lib/app-routes";
import type { TicketQueueFilters } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { refusalText } from "@/lib/utils/refusal-text";

interface Props {
    initial: { ticket: string | null; ended: EndViewAsDto["cause"] | null };
}

const { ticket: ticketCopy, viewAs } = SUPPORT_CONSOLE_COPY;

export default function SupportConsole({ initial }: Props) {
    const announce = useAnnounce();
    const claimNext = useClaimNextTicket();
    const [filters, setFilters] = useState<TicketQueueFilters>({ status: null, urgency: null });
    const [selected, setSelected] = useState(initial.ticket);
    const [problem, setProblem] = useState<string | null>(null);

    useEffect(() => {
        window.history.replaceState(null, "", selected ? consoleHref(selected) : appRoutes.supportConsole());
    }, [selected]);

    const takeNext = () => {
        setProblem(null);
        claimNext.mutate(undefined, {
            onSuccess: (ticket) => {
                setSelected(ticket.reference);
                announce({ message: fillTemplate(ticketCopy.claimed, { reference: ticket.reference }) });
            },
            onError: (error) => setProblem(refusalText(error)),
        });
    };

    return (
        <div className="flex flex-col gap-3">
            {initial.ended ? (
                <p role="status" className="text-text-secondary text-sm">
                    {viewAs.ended[initial.ended]}
                </p>
            ) : null}
            {problem ? (
                <p role="alert" className="text-error text-sm">
                    {problem}
                </p>
            ) : null}
            <div className="flex flex-col gap-4 lg:grid lg:h-[calc(100dvh-12rem)] lg:grid-cols-[20rem_minmax(0,1fr)_22rem] lg:items-stretch">
                <TicketQueue filters={filters} onFilters={setFilters} selected={selected} onSelect={setSelected} onTakeNext={takeNext} taking={claimNext.isPending} />
                <TicketWorkspace key={selected ?? "none"} reference={selected} />
                <div className="min-h-0 overflow-y-auto">{selected ? <RequesterContext key={selected} reference={selected} /> : null}</div>
            </div>
        </div>
    );
}
