import Link from "next/link";
import type { ReactNode } from "react";
import { appRoutes } from "@/lib/app-routes";
import type { RequesterContextDto } from "@/lib/contract/schemas";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { consoleHref } from "@/lib/hooks/use-view-as-session";
import { LOAD_STATUS_LABELS } from "@/lib/loads/status";
import { RECORD_LINK } from "@/lib/ui/constants";

interface Props {
    context: RequesterContextDto;
}

const { requester: copy, statuses } = SUPPORT_CONSOLE_COPY;

const labelOf = (labels: Readonly<Record<string, string | { label: string }>>, key: string) => {
    const found = Object.entries(labels).find(([candidate]) => candidate === key)?.[1];
    return typeof found === "string" ? found : (found?.label ?? key);
};

const group = (label: string, empty: boolean, children: ReactNode) => (
    <div className="flex flex-col gap-1">
        <span className="haulr-label text-text-muted">{label}</span>
        {empty ? <p className="text-text-muted text-xs">{copy.none}</p> : <ul className="flex flex-col gap-1 text-xs">{children}</ul>}
    </div>
);

export default function RequesterActivity({ context }: Props) {
    const { loads, exceptions, tickets } = context;
    if (loads.length === 0 && exceptions.length === 0 && tickets.length === 0) return <p className="text-text-secondary text-xs">{copy.noActivity}</p>;

    return (
        <div className="flex flex-col gap-3">
            {group(copy.loads, loads.length === 0,
                loads.map((load) => (
                    <li key={load.id} className="flex flex-wrap gap-x-2">
                        <Link href={appRoutes.load(load.id)} className={RECORD_LINK}>
                            {load.id}
                        </Link>
                        <span className="text-text-secondary">{`${load.origin} → ${load.destination}`}</span>
                        <span className="text-text-muted">{labelOf(LOAD_STATUS_LABELS, load.status)}</span>
                    </li>
                )),
            )}
            {group(copy.exceptions, exceptions.length === 0,
                exceptions.map((exception) => (
                    <li key={exception.id} className="flex flex-wrap gap-x-2">
                        <span className="text-text">{labelOf(EXCEPTION_COPY.types, exception.type)}</span>
                        <span className="text-text-muted">{labelOf(EXCEPTION_COPY.severities, exception.severity)}</span>
                        <Link href={appRoutes.load(exception.loadId)} className={RECORD_LINK}>
                            {exception.loadId}
                        </Link>
                    </li>
                )),
            )}
            {group(copy.tickets, tickets.length === 0,
                tickets.map((ticket) => (
                    <li key={ticket.reference} className="flex flex-wrap gap-x-2">
                        <Link href={consoleHref(ticket.reference)} className={RECORD_LINK}>
                            {ticket.reference}
                        </Link>
                        <span className="text-text-secondary truncate">{ticket.subject}</span>
                        <span className="text-text-muted">{statuses[ticket.status]}</span>
                    </li>
                )),
            )}
        </div>
    );
}
