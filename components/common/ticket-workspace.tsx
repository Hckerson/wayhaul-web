"use client";
import Link from "next/link";
import Conversation from "@/components/common/conversation";
import SectionFailure from "@/components/common/section-failure";
import TicketControls from "@/components/common/ticket-controls";
import TicketNoteForm from "@/components/common/ticket-note-form";
import TicketResponseTarget from "@/components/common/ticket-response-target";
import HudCorners from "@/components/ui/hud-corners";
import Skeleton from "@/components/ui/skeleton";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { useTicket } from "@/lib/hooks/use-tickets";
import { TICKET_STATUS_TONES } from "@/lib/support/constants";
import { RECORD_LINK } from "@/lib/ui/constants";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    reference: string | null;
}

const { ticket: copy, statuses, categories, handOff } = SUPPORT_CONSOLE_COPY;
const FRAME = "border-border-dark bg-background relative flex min-h-0 flex-col border";

export default function TicketWorkspace({ reference }: Props) {
    const ticket = useTicket(reference);

    if (!reference) return <section className={`${FRAME} text-text-secondary p-4 text-sm`}>{copy.empty}</section>;
    if (ticket.isError && !ticket.data) {
        const failure = failureFrom(ticket.error);
        return <section className={`${FRAME} p-4`}>{failure?.errorClass === "not-found" ? <p className="text-text-secondary text-sm">{copy.missing}</p> : <SectionFailure label={reference} failure={failure} onRetry={() => void ticket.refetch()} />}</section>;
    }
    if (!ticket.data) return <Skeleton lines={6} className={`${FRAME} p-4`} />;

    const view = ticket.data;

    return (
        <section aria-label={view.subject} className={FRAME}>
            <HudCorners />
            <header className="border-border flex flex-col gap-2 border-b p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <h2 className="text-text text-base font-medium">{view.subject}</h2>
                    <StatusLabel label={statuses[view.status]} tone={TICKET_STATUS_TONES[view.status]} />
                </div>
                <p className="text-text-muted flex flex-wrap gap-x-2 text-xs">
                    <span className="text-text-secondary font-mono">{view.reference}</span>
                    <span aria-hidden>·</span>
                    <span>{categories[view.category]}</span>
                    <span aria-hidden>·</span>
                    <TicketResponseTarget item={view} />
                    {view.load ? (
                        <>
                            <span aria-hidden>·</span>
                            <Link href={appRoutes.load(view.load)} className={RECORD_LINK}>{`${copy.load} ${view.load}`}</Link>
                        </>
                    ) : null}
                </p>
                <p className="text-text-secondary max-w-prose text-sm whitespace-pre-wrap">{view.description}</p>
                <p className="text-text-muted text-xs">{view.writeConsent ? copy.consent : copy.noConsent}</p>
                {view.handoff ? <p className="text-text-secondary text-xs">{fillTemplate(copy.handedOff, { team: handOff.teams[view.handoff.team], name: view.handoff.by, reason: view.handoff.reason })}</p> : null}
                <TicketControls ticket={view} />
            </header>
            <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
                <Conversation threadId={view.threadId} showHeader={false} className="min-h-[24rem] flex-1" />
                {view.mine ? <TicketNoteForm reference={view.reference} /> : null}
            </div>
        </section>
    );
}
