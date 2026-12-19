"use client";
import { useState } from "react";
import TicketHandOffDialog from "@/components/common/ticket-hand-off-dialog";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import Select from "@/components/ui/select";
import type { TicketDto } from "@/lib/contract/schemas";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { useTicketActions } from "@/lib/hooks/use-ticket-actions";
import { SETTABLE_TICKET_STATUSES } from "@/lib/support/constants";
import type { HandOffTeam } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { refusalText } from "@/lib/utils/refusal-text";

interface Props {
    ticket: TicketDto;
}

const { ticket: copy, statuses, handOff: handOffCopy } = SUPPORT_CONSOLE_COPY;
const STATUS_OPTIONS = SETTABLE_TICKET_STATUSES.map((value) => ({ value, label: statuses[value] }));

export default function TicketControls({ ticket }: Props) {
    const actions = useTicketActions(ticket.reference);
    const announce = useAnnounce();
    const [problem, setProblem] = useState<string | null>(null);
    const [handingOff, setHandingOff] = useState(false);
    const { reference, version } = ticket;
    const held = ticket.assignee !== null && !ticket.mine;
    const fail = (error: unknown) => setProblem(refusalText(error));
    const said = (template: string, values: Record<string, string> = {}) => () => {
        setProblem(null);
        announce({ message: fillTemplate(template, { reference, ...values }) });
    };

    const handOff = (team: HandOffTeam, reason: string) =>
        actions.handOff.mutate(
            { version, team, reason },
            {
                onSuccess: () => {
                    setHandingOff(false);
                    said(handOffCopy.done, { team: handOffCopy.teams[team] })();
                },
                onError: fail,
            },
        );

    return (
        <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-end gap-2">
                {ticket.mine ? (
                    <Button tone="ghost" size="sm" pending={actions.release.isPending} pendingLabel={copy.releasing} onPress={() => actions.release.mutate(version, { onSuccess: said(copy.released), onError: fail })}>
                        {copy.release}
                    </Button>
                ) : (
                    <Button tone="ink" size="sm" isDisabled={!ticket.canClaim} pending={actions.claim.isPending} pendingLabel={copy.claiming} onPress={() => actions.claim.mutate(version, { onSuccess: said(copy.claimed), onError: fail })}>
                        {copy.claim}
                    </Button>
                )}
                {ticket.mine ? (
                    <>
                        <Select
                            label={copy.statusLabel}
                            size="sm"
                            options={STATUS_OPTIONS}
                            value={ticket.status === "escalated" ? null : ticket.status}
                            onChange={(status) => actions.status.mutate({ version, status }, { onSuccess: said(copy.statusChanged, { status: statuses[status] }), onError: fail })}
                            isDisabled={actions.status.isPending}
                        />
                        <Button tone="outline" size="sm" onPress={() => setHandingOff(true)}>
                            {handOffCopy.open}
                        </Button>
                    </>
                ) : null}
            </div>
            {held ? <p className="text-text-secondary text-xs">{fillTemplate(copy.heldBy, { name: ticket.assignee?.name ?? "" })}</p> : null}
            {!ticket.mine && !held && ticket.canClaim ? <p className="text-text-muted text-xs">{copy.claimFirst}</p> : null}
            {problem && !handingOff ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            <TicketHandOffDialog key={handingOff ? reference : "closed"} reference={handingOff ? reference : null} pending={actions.handOff.isPending} error={handingOff ? problem : null} onClose={() => setHandingOff(false)} onHandOff={handOff} />
        </div>
    );
}
