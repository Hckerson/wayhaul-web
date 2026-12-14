"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import { Download } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import ProgressLine from "@/components/ui/progress-line";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { DOCUMENTS } from "@/lib/documents/constants";
import { useExportDownload, useExportJob } from "@/lib/hooks/use-export-job";
import { useBulkDownload } from "@/lib/hooks/use-org-documents";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { fileSize } from "@/lib/utils/format-number";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    documentIds: readonly string[];
    sizeBytes: number;
    exportId: string | null;
    onJob: (exportId: string) => void;
    onClose: () => void;
}

const copy = DOCUMENTS_COPY.bulk;

export default function DocumentBulkDialog({ documentIds, sizeBytes, exportId, onJob, onClose }: Props) {
    const start = useBulkDownload();
    const job = useExportJob(start.data?.id ?? exportId);
    const download = useExportDownload();
    const asked = useRef(false);
    const state = job.data ?? start.data;
    const large = documentIds.length > DOCUMENTS.bulkInstant;
    const waiting = large && !state && !start.isPending && exportId === null;
    const failure = failureFrom(start.error ?? job.error ?? download.error);
    const failed = state?.status === "failed" || state?.status === "expired" || failure !== null;
    const count = state?.rowCount ?? documentIds.length;

    const begin = () => start.mutate(documentIds, { onSuccess: ({ id }) => onJob(id) });
    const quick = useEffectEvent(() => begin());

    useEffect(() => {
        if (asked.current || large || exportId !== null) return;
        asked.current = true;
        quick();
    }, [large, exportId]);

    const save = () => {
        if (state) download.mutate(state.id, { onSuccess: ({ url }) => window.location.assign(url) });
    };

    const action = waiting ? (
        <Button onPress={begin}>{copy.start}</Button>
    ) : failed ? (
        <Button tone="outline" pending={start.isPending} onPress={begin}>
            {copy.retry}
        </Button>
    ) : (
        <Button icon={Download} pending={download.isPending} disabledReason={state?.status === "ready" ? undefined : pluralize(count, copy.preparing)} onPress={save}>
            {copy.download}
        </Button>
    );

    return (
        <Dialog
            isOpen
            onOpenChange={(open) => (open ? undefined : onClose())}
            title={copy.title}
            width="sm"
            footer={
                <>
                    <Button tone="ghost" onPress={onClose}>
                        {copy.close}
                    </Button>
                    {action}
                </>
            }
        >
            <div aria-live="polite" className="flex flex-col gap-2 text-sm">
                {waiting || large ? <p className="text-text">{pluralize(count, copy.scope).replace("{size}", fileSize(sizeBytes))}</p> : null}
                {large ? <p className="text-text-muted text-xs text-pretty">{fillTemplate(copy.background, { limit: String(DOCUMENTS.bulkInstant) })}</p> : null}
                {failed ? <p className="text-error">{failure ? errorMessage(failure) : copy.failed}</p> : null}
                {!failed && state?.status === "ready" ? <p className="text-text">{copy.ready}</p> : null}
                {!failed && !waiting && state?.status !== "ready" ? (
                    <>
                        <ProgressLine value={state?.progress} className="bg-border" />
                        <p className="text-text-secondary">{pluralize(count, copy.preparing)}</p>
                    </>
                ) : null}
            </div>
        </Dialog>
    );
}
