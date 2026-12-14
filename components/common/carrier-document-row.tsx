"use client";
import Button from "@/components/ui/button";
import type { CompanyDocumentRequirementDto } from "@/lib/contract/schemas";
import { DOCUMENT_STEP_COPY } from "@/lib/data/carrier-onboarding/step-copy";
import { minimumsText, requirementText, reviewText, typeName } from "@/lib/documents/view";
import type { QueuedUpload } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    requirement: CompanyDocumentRequirementDto;
    queued: readonly QueuedUpload[];
    online: boolean;
    readOnly: boolean;
    onUpload: () => void;
    onDiscard: (id: string) => void;
}

const copy = DOCUMENT_STEP_COPY;
const TONES: Record<CompanyDocumentRequirementDto["status"], string> = {
    missing: "text-text-secondary",
    pending: "text-text-secondary",
    current: "text-signal-success",
    expiring: "text-signal-warning",
    expired: "text-signal-danger",
    rejected: "text-signal-danger",
};

export default function CarrierDocumentRow({ requirement, queued, online, readOnly, onUpload, onDiscard }: Props) {
    const { type } = requirement;
    const latest = requirement.history[0] ?? null;
    const status = [requirementText(requirement), latest ? reviewText(latest) : null].filter(Boolean).join(" · ");
    const why = type === "carrierAgreement" ? null : copy.why[type];

    return (
        <li className="border-border flex flex-col gap-2 border-b py-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 flex-col gap-1">
                    <p className="text-text text-sm">{typeName(type)}</p>
                    {why ? <p className="text-text-muted text-xs">{why}</p> : null}
                    {requirement.minimums ? <p className="text-text-muted text-xs">{minimumsText(requirement.minimums)}</p> : null}
                    <p role="status" className={`text-xs ${TONES[requirement.status]}`}>
                        {status || copy.states[requirement.status]}
                    </p>
                    {type === "w9" && !online ? <p className="text-text-muted text-xs">{copy.w9Offline}</p> : null}
                </div>
                {readOnly ? null : (
                    <Button tone="outline" size="sm" onPress={onUpload}>
                        {latest ? copy.replace : copy.upload}
                    </Button>
                )}
            </div>
            {queued.map((entry) => (
                <div key={entry.id} role="status" className="border-signal-info-edge bg-signal-info-wash flex flex-wrap items-center justify-between gap-2 border px-3 py-2 text-xs">
                    <span className="text-text text-pretty">{entry.failure ? fillTemplate(copy.queuedFailed, { name: entry.fileName, reason: entry.failure }) : fillTemplate(copy.queued, { name: entry.fileName })}</span>
                    <Button tone="quiet" size="sm" onPress={() => onDiscard(entry.id)}>
                        {copy.discard}
                    </Button>
                </div>
            ))}
        </li>
    );
}
