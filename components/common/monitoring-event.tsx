"use client";
import Link from "next/link";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import StatusLabel from "@/components/ui/status-label";
import TextArea from "@/components/ui/text-area";
import { appRoutes } from "@/lib/app-routes";
import { COMPLIANCE_DASHBOARD } from "@/lib/compliance/constants";
import { vettingDay, vettingTime } from "@/lib/compliance/view";
import type { MonitoringEventDto } from "@/lib/contract/schemas";
import { COMPLIANCE_DASHBOARD_COPY } from "@/lib/data/compliance/dashboard-copy";
import { useAcknowledgeMonitoring } from "@/lib/hooks/use-compliance";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    event: MonitoringEventDto;
    domId: string;
    onAcknowledged: () => void;
}

const copy = COMPLIANCE_DASHBOARD_COPY.monitoring;

export default function MonitoringEvent({ event, domId, onAcknowledged }: Props) {
    const fieldId = useId();
    const acknowledge = useAcknowledgeMonitoring();
    const [open, setOpen] = useState(false);
    const [note, setNote] = useState("");
    const [problem, setProblem] = useState<string | undefined>();
    const failure = acknowledge.isError ? failureFrom(acknowledge.error) : null;

    const save = () => {
        if (!note.trim()) return setProblem(copy.noteMissing);
        setProblem(undefined);
        acknowledge.mutate({ eventId: event.id, input: { version: event.version, note: note.trim() } }, { onSuccess: onAcknowledged });
    };

    return (
        <li id={domId} tabIndex={-1} className="border-border flex flex-col gap-1 border-b py-2.5 outline-none first:pt-0 last:border-b-0 last:pb-0">
            <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-text text-sm">{copy.types[event.type]}</h3>
                <Link href={appRoutes.carrierVetting(event.carrier.id)} className="text-text-secondary hover:text-text text-xs underline underline-offset-4">
                    {fillTemplate(copy.openCarrier, { carrier: event.carrier.name })}
                </Link>
            </div>
            <p className="text-text-secondary text-xs">{event.detail}</p>
            <p className="text-text-muted flex flex-wrap gap-x-3 text-xs">
                <span>{fillTemplate(copy.effective, { date: vettingDay(event.effectiveAt) })}</span>
                <span>{copy.source[event.source]}</span>
            </p>
            <StatusLabel label={copy.action[event.action]} tone={event.action === "suspended" ? "danger" : event.action === "reminderSent" ? "warning" : "muted"} />
            {event.acknowledged ? (
                <p className="text-text text-xs">{fillTemplate(copy.acknowledged, { name: event.acknowledged.byName, date: vettingTime(event.acknowledged.at), note: event.acknowledged.note })}</p>
            ) : open ? (
                <div className="flex flex-col gap-2">
                    <Field id={fieldId} label={copy.note} error={problem}>
                        {(control) => <TextArea {...control} value={note} maxLength={COMPLIANCE_DASHBOARD.noteMax} placeholder={copy.notePlaceholder} onChange={(change) => setNote(change.target.value)} />}
                    </Field>
                    {failure ? <p className="text-error text-xs">{failure.message}</p> : null}
                    <div className="flex gap-2">
                        <Button tone="outline" size="sm" pending={acknowledge.isPending} onPress={save}>
                            {copy.save}
                        </Button>
                        <Button tone="quiet" size="sm" isDisabled={acknowledge.isPending} onPress={() => setOpen(false)}>
                            {copy.cancel}
                        </Button>
                    </div>
                </div>
            ) : (
                <Button tone="quiet" size="sm" className="self-start" onPress={() => setOpen(true)}>
                    {copy.acknowledge}
                </Button>
            )}
        </li>
    );
}
