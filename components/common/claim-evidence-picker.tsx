"use client";
import DocumentUpload from "@/components/common/document-upload";
import Checkbox from "@/components/ui/checkbox";
import Disclosure from "@/components/ui/disclosure";
import Skeleton from "@/components/ui/skeleton";
import { useSession } from "@/components/providers/session-provider";
import { can } from "@/lib/auth/capabilities";
import type { ClaimDocumentType } from "@/lib/types";
import { CLAIM_FILING_COPY } from "@/lib/data/claims/filing-copy";
import { LOAD_RECORD_COPY } from "@/lib/data/loads/record-copy";
import { useDocuments } from "@/lib/hooks/use-documents";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    id: string;
    loadId: string;
    required: readonly ClaimDocumentType[];
    selected: readonly string[];
    onChange: (documentIds: string[]) => void;
    error?: string;
}

const copy = CLAIM_FILING_COPY.evidence;
const typeNames = (types: readonly ClaimDocumentType[]) => types.map((type) => LOAD_RECORD_COPY.documents.types[type]).join(", ");

export default function ClaimEvidencePicker({ id, loadId, required, selected, onChange, error }: Props) {
    const session = useSession();
    const documents = useDocuments(loadId);
    const ready = (documents.data ?? []).filter((document) => document.scanStatus === "clean");
    const chosen = ready.filter((document) => selected.includes(document.id));
    const missing = required.filter((type) => !chosen.some((document) => document.type === type));
    const toggle = (documentId: string, on: boolean) => onChange(on ? [...selected, documentId] : selected.filter((item) => item !== documentId));

    return (
        <fieldset id={id} tabIndex={-1} aria-describedby={`${id}-status`} className="flex flex-col gap-2 outline-none">
            <legend className="haulr-label text-text-muted mb-1">{copy.legend}</legend>
            <p className="text-text-secondary text-xs">{fillTemplate(copy.required, { types: typeNames(required) })}</p>
            {documents.isPending ? (
                <Skeleton lines={2} />
            ) : ready.length === 0 ? (
                <p className="text-text-muted text-xs">{copy.none}</p>
            ) : (
                <ul className="flex flex-col gap-1.5">
                    {ready.map((document) => (
                        <li key={document.id}>
                            <Checkbox isSelected={selected.includes(document.id)} onChange={(on) => toggle(document.id, on)}>
                                <span className="text-text">{document.fileName}</span> <span className="text-text-muted">· {LOAD_RECORD_COPY.documents.types[document.type]}</span>
                            </Checkbox>
                        </li>
                    ))}
                </ul>
            )}
            <p id={`${id}-status`} aria-live="polite" className={error ? "text-error text-xs" : missing.length > 0 ? "text-signal-warning text-xs" : "text-signal-success text-xs"}>
                {error ?? (missing.length > 0 ? fillTemplate(copy.missing, { types: typeNames(missing) }) : copy.complete)}
            </p>
            {session && can(session.roles, "uploadDocument") ? (
                <Disclosure title={copy.upload}>
                    <DocumentUpload loadId={loadId} />
                </Disclosure>
            ) : null}
        </fieldset>
    );
}
