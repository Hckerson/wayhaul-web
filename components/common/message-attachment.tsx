"use client";
import { Document, Download, Image } from "@carbon/icons-react";
import IconButton from "@/components/ui/icon-button";
import type { MessageAttachmentDto } from "@/lib/contract/schemas";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { useAttachmentDownload } from "@/lib/hooks/use-messages";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    attachment: MessageAttachmentDto;
    downloadable: boolean;
}

const { conversation: copy } = MESSAGING_COPY;
const KILOBYTE = 1_024;

export default function MessageAttachment({ attachment, downloadable }: Props) {
    const download = useAttachmentDownload();
    const Icon = attachment.contentType === "application/pdf" ? Document : Image;
    const state = attachment.scanStatus === "rejected" ? copy.rejected : attachment.scanStatus === "clean" ? null : copy.checking;

    return (
        <span className="border-border bg-background flex min-w-0 items-center gap-2 border px-2 py-1.5 text-xs">
            <Icon aria-hidden className="text-text-muted size-4 shrink-0" />
            <span className="flex min-w-0 flex-col">
                <span className="text-text truncate" title={attachment.fileName}>
                    {attachment.fileName}
                </span>
                <span className={attachment.scanStatus === "rejected" ? "text-error" : "text-text-muted"}>{state ?? `${Math.max(1, Math.round(attachment.sizeBytes / KILOBYTE))} KB`}</span>
            </span>
            {downloadable && attachment.scanStatus === "clean" ? (
                <IconButton
                    label={fillTemplate(copy.download, { name: attachment.fileName })}
                    icon={Download}
                    size="sm"
                    isDisabled={download.isPending}
                    onPress={() => download.mutate(attachment.id, { onSuccess: ({ url }) => window.location.assign(url) })}
                />
            ) : null}
        </span>
    );
}
