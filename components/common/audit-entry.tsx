import Disclosure from "@/components/ui/disclosure";
import StatusLabel from "@/components/ui/status-label";
import { actorText, auditTime, changeText, humanise, targetText } from "@/lib/audit/view";
import type { AuditEntryDto } from "@/lib/contract/schemas";
import { AUDIT_COPY } from "@/lib/data/audit/copy";
import type { SignalTone } from "@/lib/types";

interface Props {
    entry: AuditEntryDto;
}

const copy = AUDIT_COPY.entry;
const TONES = { member: "neutral", staff: "warning", apiKey: "info", system: "muted" } satisfies Record<AuditEntryDto["actorType"], SignalTone>;
const TERM = "text-text-muted text-xs";
const VALUE = "text-text text-xs break-words";

export default function AuditEntry({ entry }: Props) {
    const network = [entry.ip, entry.userAgent].filter(Boolean).join(" · ");

    return (
        <li className="border-border flex flex-col gap-1.5 border-b py-3 last:border-b-0">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <time dateTime={entry.at} className="text-text-muted text-xs tabular-nums">
                    {auditTime(entry.at)}
                </time>
                <span className="text-text text-sm">{humanise(entry.action)}</span>
                <span className="text-text-secondary min-w-0 text-sm break-words">{targetText(entry)}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
                <StatusLabel label={AUDIT_COPY.actorTypes[entry.actorType]} tone={TONES[entry.actorType]} />
                <span className="text-text-secondary">{actorText(entry)}</span>
            </div>
            <Disclosure title={copy.details} level={3}>
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5">
                    {entry.changes.length > 0 ? (
                        <>
                            <dt className={TERM}>{copy.changes}</dt>
                            <dd className={VALUE}>
                                <ul className="flex flex-col gap-0.5">
                                    {entry.changes.map((change) => (
                                        <li key={change.field}>{changeText(change)}</li>
                                    ))}
                                </ul>
                            </dd>
                        </>
                    ) : null}
                    {entry.reason ? (
                        <>
                            <dt className={TERM}>{copy.reason}</dt>
                            <dd className={VALUE}>{entry.reason}</dd>
                        </>
                    ) : null}
                    {network ? (
                        <>
                            <dt className={TERM}>{copy.network}</dt>
                            <dd className={VALUE}>{network}</dd>
                        </>
                    ) : null}
                    <dt className={TERM}>{copy.correlation}</dt>
                    <dd className={`${VALUE} font-mono`}>{entry.correlationId}</dd>
                </dl>
            </Disclosure>
        </li>
    );
}
