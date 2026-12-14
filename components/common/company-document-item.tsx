"use client";
import { useState } from "react";
import CompanyDocumentUpload from "@/components/common/company-document-upload";
import CompanyDocumentVersions from "@/components/common/company-document-versions";
import Button from "@/components/ui/button";
import StatusLabel from "@/components/ui/status-label";
import type { CompanyDocumentRequirementDto } from "@/lib/contract/schemas";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { minimumsText, requirementText, typeName } from "@/lib/documents/view";

interface Props {
    requirement: CompanyDocumentRequirementDto;
}

const copy = DOCUMENTS_COPY.company;

export default function CompanyDocumentItem({ requirement }: Props) {
    const [uploading, setUploading] = useState(false);
    const { status, current, history, minimums, canUpload } = requirement;
    const text = requirementText(requirement);

    return (
        <li className="border-border flex flex-col gap-2 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
            <div className="flex flex-wrap items-start gap-3">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-text text-sm">{typeName(requirement.type)}</h3>
                        <StatusLabel label={copy.status[status]} tone={copy.tones[status]} pulse={status === "pending"} />
                    </div>
                    {current ? <p className="text-text-secondary text-xs break-all">{current.fileName}</p> : null}
                    {text ? <p className={status === "expired" || status === "missing" || status === "rejected" ? "text-error text-xs" : "text-text-secondary text-xs"}>{text}</p> : null}
                    {minimums ? <p className="text-text-muted text-xs">{minimumsText(minimums)}</p> : null}
                </div>
                {canUpload ? (
                    <Button tone={status === "current" ? "ghost" : "outline"} size="sm" onPress={() => setUploading(true)}>
                        {history.length > 0 ? copy.replace : copy.upload}
                    </Button>
                ) : (
                    <p className="text-text-muted max-w-48 text-xs text-pretty">{copy.askAdmin}</p>
                )}
            </div>
            {history.length > 0 ? <CompanyDocumentVersions history={history} /> : null}
            {uploading ? <CompanyDocumentUpload requirement={requirement} onClose={() => setUploading(false)} /> : null}
        </li>
    );
}
