"use client";
import { useId, useState } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import DateField from "@/components/ui/date-field";
import Dialog from "@/components/ui/dialog";
import Field from "@/components/ui/field";
import FileDrop from "@/components/ui/file-drop";
import FileRow from "@/components/ui/file-row";
import Input from "@/components/ui/input";
import type { CompanyDocumentRequirementDto } from "@/lib/contract/schemas";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { EXPIRING_TYPES } from "@/lib/documents/constants";
import { typeName } from "@/lib/documents/view";
import { useCompanyUpload, type CompanyUpload } from "@/lib/hooks/use-org-documents";
import { DOCUMENT_CONTENT_TYPES, DOCUMENT_RULES } from "@/lib/loads/constants";
import { errorMessage, failureFrom, staleText } from "@/lib/utils/action-result";
import { centsFrom } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { BYTES_PER_MEGABYTE } from "@/lib/utils/format-number";

interface Props {
    requirement: CompanyDocumentRequirementDto;
    onClose: () => void;
    onOffline?: (upload: CompanyUpload) => void;
}

const copy = DOCUMENTS_COPY.upload;

export default function CompanyDocumentUpload({ requirement, onClose, onOffline }: Props) {
    const upload = useCompanyUpload();
    const announce = useAnnounce();
    const fieldId = useId();
    const [file, setFile] = useState<File | null>(null);
    const [rejected, setRejected] = useState<string[]>([]);
    const [expiresOn, setExpiresOn] = useState<string | null>(null);
    const [liability, setLiability] = useState("");
    const [cargo, setCargo] = useState("");
    const name = typeName(requirement.type);
    const insured = EXPIRING_TYPES.includes(requirement.type);
    const latest = requirement.history[0] ?? null;
    const amounts = { liability: centsFrom(liability), cargo: centsFrom(cargo) };
    const failure = failureFrom(upload.error);
    const problem = failure ? (failure.errorClass === "precondition" ? staleText(failure, copy.stale, copy.staleNamed) : errorMessage(failure)) : undefined;

    const coverage = insured ? (expiresOn && amounts.liability !== null && amounts.cargo !== null ? { expiresOn, liabilityCents: amounts.liability, cargoCents: amounts.cargo } : null) : {};

    const send = (picked: File) => {
        if (!coverage) return;
        const pending = { file: picked, request: { type: requirement.type, replaces: latest?.id ?? null, ...coverage } };
        const queue = () => {
            onOffline?.(pending);
            onClose();
        };
        if (onOffline && !navigator.onLine) return queue();
        setFile(picked);
        upload.mutate(pending, {
            onSuccess: () => {
                announce({ message: copy.done });
                onClose();
            },
            onError: (cause) => {
                if (onOffline && failureFrom(cause)?.errorClass === "offline") queue();
            },
        });
    };

    const footer = (
        <Button tone="ghost" onPress={onClose}>
            {copy.cancel}
        </Button>
    );

    return (
        <Dialog isOpen onOpenChange={(open) => (open ? undefined : onClose())} title={fillTemplate(copy.title, { name })} width="sm" footer={footer}>
            <div className="flex flex-col gap-4">
                {latest ? <p className="text-text-secondary text-sm text-pretty">{fillTemplate(copy.replacing, { version: String(latest.version) })}</p> : null}
                {insured ? (
                    <>
                        <Field id={`${fieldId}-expires`} label={copy.expires}>
                            {(control) => <DateField {...control} value={expiresOn} onChange={setExpiresOn} />}
                        </Field>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <Field id={`${fieldId}-liability`} label={copy.liability} error={liability !== "" && amounts.liability === null ? copy.pickAmount : undefined}>
                                {(control) => <Input {...control} inputMode="decimal" unit={copy.unit} value={liability} onChange={(event) => setLiability(event.target.value)} />}
                            </Field>
                            <Field id={`${fieldId}-cargo`} label={copy.cargo} error={cargo !== "" && amounts.cargo === null ? copy.pickAmount : undefined}>
                                {(control) => <Input {...control} inputMode="decimal" unit={copy.unit} value={cargo} onChange={(event) => setCargo(event.target.value)} />}
                            </Field>
                        </div>
                    </>
                ) : null}
                {file ? (
                    <ul className="flex flex-col">
                        <FileRow
                            name={file.name}
                            sizeBytes={file.size}
                            state={upload.isError ? "failed" : "uploading"}
                            progress={upload.progress}
                            message={problem}
                            onRetry={upload.isError && failure?.errorClass !== "precondition" ? () => send(file) : undefined}
                            onRemove={upload.isError ? () => setFile(null) : undefined}
                        />
                    </ul>
                ) : (
                    <FileDrop
                        label={copy.drop}
                        accept={DOCUMENT_CONTENT_TYPES}
                        maxSizeMb={DOCUMENT_RULES.maxBytes / BYTES_PER_MEGABYTE}
                        maxFiles={1}
                        disabledReason={coverage ? undefined : copy.fillFirst}
                        onFiles={(files) => (files[0] ? send(files[0]) : undefined)}
                        onReject={setRejected}
                    />
                )}
                {rejected.map((message) => (
                    <p key={message} role="alert" className="text-error text-xs">
                        {message}
                    </p>
                ))}
            </div>
        </Dialog>
    );
}
