"use client";
import { Download } from "@carbon/icons-react";
import Disclosure from "@/components/ui/disclosure";
import IconButton from "@/components/ui/icon-button";
import type { OrgDocumentDto } from "@/lib/contract/schemas";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { documentDay, reviewText } from "@/lib/documents/view";
import { useDocumentDownload } from "@/lib/hooks/use-documents";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    history: readonly OrgDocumentDto[];
}

const copy = DOCUMENTS_COPY.company;

export default function CompanyDocumentVersions({ history }: Props) {
    const download = useDocumentDownload();

    return (
        <Disclosure title={copy.history} level={4}>
            <ol className="flex flex-col">
                {history.map((document) => (
                    <li key={document.id} className="border-border flex items-start gap-3 border-b py-2 last:border-b-0">
                        <div className="flex min-w-0 flex-1 flex-col gap-0.5 text-xs">
                            <p className="text-text break-all">{fillTemplate(copy.version, { version: String(document.version), name: document.uploadedByName, date: documentDay(document.createdAt) })}</p>
                            <p className={document.review?.status === "rejected" ? "text-error" : "text-text-muted"}>{reviewText(document)}</p>
                        </div>
                        {document.canOpen && document.scanStatus === "clean" ? (
                            <IconButton
                                label={fillTemplate(copy.download, { name: document.fileName })}
                                icon={Download}
                                size="sm"
                                pending={download.isPending && download.variables === document.id}
                                onPress={() => download.mutate(document.id, { onSuccess: ({ url }) => window.location.assign(url) })}
                            />
                        ) : null}
                    </li>
                ))}
            </ol>
        </Disclosure>
    );
}
