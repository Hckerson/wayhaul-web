import CompanyDocumentVersions from "@/components/common/company-document-versions";
import Panel from "@/components/ui/panel";
import StatusLabel from "@/components/ui/status-label";
import { coverageText, itemsText, vettingDay } from "@/lib/compliance/view";
import type { CarrierVettingDto } from "@/lib/contract/schemas";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { requirementText, typeName } from "@/lib/documents/view";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    vetting: CarrierVettingDto;
}

const copy = VETTING_COPY.documents;
const status = DOCUMENTS_COPY.company;

export default function VettingDocuments({ vetting }: Props) {
    const missing = vetting.documents.filter((requirement) => requirement.status === "missing").map((requirement) => requirement.type);

    return (
        <Panel label={copy.label}>
            <ul className="flex flex-col gap-1.5 text-xs">
                {vetting.insurance.map((line) => {
                    const expired = line.expiresAt !== null && Date.parse(line.expiresAt) < new Date().getTime();
                    return (
                        <li key={line.kind} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span className="text-text">{coverageText(line)}</span>
                            <StatusLabel label={line.meets ? copy.meets : expired ? copy.expired : copy.short} tone={line.meets ? "success" : "danger"} />
                            {line.expiresAt ? <span className="text-text-muted">{fillTemplate(copy.expires, { date: vettingDay(line.expiresAt) })}</span> : null}
                        </li>
                    );
                })}
            </ul>
            <p className={missing.length ? "text-error text-xs" : "text-text-secondary text-xs"}>{missing.length ? fillTemplate(copy.missing, { items: itemsText(missing) }) : copy.allPresent}</p>
            <ul className="flex flex-col">
                {vetting.documents.map((requirement) => (
                    <li key={requirement.type} className="border-border flex flex-col gap-1 border-b py-2 last:border-b-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-text text-sm">{typeName(requirement.type)}</h3>
                            <StatusLabel label={status.status[requirement.status]} tone={status.tones[requirement.status]} />
                        </div>
                        {requirement.current ? <p className="text-text-secondary text-xs break-all">{requirement.current.fileName}</p> : null}
                        {requirementText(requirement) ? <p className="text-text-muted text-xs">{requirementText(requirement)}</p> : null}
                        {requirement.history.length ? <CompanyDocumentVersions history={requirement.history} /> : null}
                    </li>
                ))}
            </ul>
            <p className="text-text-muted text-xs">{copy.reviewerOnly}</p>
        </Panel>
    );
}
