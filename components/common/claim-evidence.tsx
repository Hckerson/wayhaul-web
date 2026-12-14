"use client";
import { getLocalTimeZone } from "@internationalized/date";
import { useState } from "react";
import DocumentRow from "@/components/common/document-row";
import SectionState from "@/components/common/section-state";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import Disclosure from "@/components/ui/disclosure";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { ClaimDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { CLAIM_DETAIL_COPY } from "@/lib/data/claims/detail-copy";
import { LOAD_RECORD_COPY } from "@/lib/data/loads/record-copy";
import { useClaimActions } from "@/lib/hooks/use-claims";
import { useDocuments } from "@/lib/hooks/use-documents";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    claim: ClaimDto;
}

const copy = CLAIM_DETAIL_COPY.evidence;
const names = (types: readonly ClaimDto["requiredEvidence"][number][]) => types.map((type) => LOAD_RECORD_COPY.documents.types[type]).join(", ");

export default function ClaimEvidence({ claim }: Props) {
    const documents = useDocuments(claim.loadId);
    const { evidence: attach } = useClaimActions(claim.id);
    const announce = useAnnounce();
    const zone = getLocalTimeZone();
    const [picked, setPicked] = useState<string[]>([]);
    const attachedIds = claim.evidence.map((item) => item.documentId);
    const spare = (documents.data ?? []).filter((document) => document.scanStatus === "clean" && !attachedIds.includes(document.id));
    const failure = attach.error ? failureFrom(attach.error) : null;

    const submit = () =>
        attach.mutate(
            { documentIds: picked, version: claim.version },
            {
                onSuccess: () => {
                    setPicked([]);
                    announce({ message: copy.attached });
                },
            },
        );

    return (
        <Panel label={copy.label}>
            <div className="flex flex-col gap-3">
                <p className="text-text-secondary text-xs">
                    {fillTemplate(copy.required, { type: CLAIMS_COPY.types[claim.type].toLowerCase(), types: names(claim.requiredEvidence) })}
                    {claim.missingEvidence.length > 0 ? <span className="text-signal-warning"> {fillTemplate(copy.missing, { types: names(claim.missingEvidence) })}</span> : null}
                </p>
                <SectionState
                    label={copy.label}
                    query={documents}
                    isEmpty={(list) => !list.some((document) => attachedIds.includes(document.id))}
                    empty={<p className="text-text-muted text-xs">{copy.empty}</p>}
                >
                    {(list) => (
                        <ul className="flex flex-col">
                            {list
                                .filter((document) => attachedIds.includes(document.id))
                                .map((document) => (
                                    <DocumentRow key={document.id} document={document} zone={zone} />
                                ))}
                        </ul>
                    )}
                </SectionState>
                {claim.can.addEvidence ? (
                    <Disclosure title={copy.add}>
                        {spare.length === 0 ? (
                            <p className="text-text-muted text-xs">{copy.none}</p>
                        ) : (
                            <div className="flex flex-col gap-2">
                                {spare.map((document) => (
                                    <Checkbox key={document.id} isSelected={picked.includes(document.id)} onChange={(on) => setPicked(on ? [...picked, document.id] : picked.filter((id) => id !== document.id))}>
                                        <span className="text-text">{document.fileName}</span> <span className="text-text-muted">· {LOAD_RECORD_COPY.documents.types[document.type]}</span>
                                    </Checkbox>
                                ))}
                                {failure ? (
                                    <p role="alert" className="text-error text-xs">
                                        {errorMessage(failure)}
                                    </p>
                                ) : null}
                                <Button tone="outline" size="sm" className="self-start" isDisabled={picked.length === 0} pending={attach.isPending} onPress={submit}>
                                    {fillTemplate(copy.attach, { count: String(picked.length) })}
                                </Button>
                            </div>
                        )}
                    </Disclosure>
                ) : claim.status === "Resolved" || claim.status === "Denied" ? (
                    <p className="text-text-muted text-xs">{copy.locked}</p>
                ) : null}
            </div>
        </Panel>
    );
}
