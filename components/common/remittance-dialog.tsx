"use client";
import { useEffect, useEffectEvent, useRef } from "react";
import { Download } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import ProgressLine from "@/components/ui/progress-line";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { useExportDownload, useExportJob } from "@/lib/hooks/use-export-job";
import { useRequestRemittances } from "@/lib/hooks/use-settlements";
import { EXPORT_RULES } from "@/lib/loads/shipments";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    settlementIds: readonly string[];
    onClose: () => void;
}

const copy = SETTLEMENTS_COPY.remittance;

export default function RemittanceDialog({ settlementIds, onClose }: Props) {
    const start = useRequestRemittances();
    const job = useExportJob(start.data?.id ?? null);
    const download = useExportDownload();
    const asked = useRef(false);
    const state = job.data ?? start.data;
    const failure = failureFrom(start.error ?? job.error ?? download.error);
    const failed = state?.status === "failed" || state?.status === "expired" || failure !== null;

    const begin = useEffectEvent(() => start.mutate(settlementIds));

    useEffect(() => {
        if (asked.current) return;
        asked.current = true;
        begin();
    }, []);

    const save = () => {
        if (state) download.mutate(state.id, { onSuccess: ({ url }) => window.location.assign(url) });
    };

    const footer = (
        <>
            <Button tone="ghost" onPress={onClose}>
                {copy.close}
            </Button>
            {failed ? (
                <Button tone="outline" pending={start.isPending} onPress={() => start.mutate(settlementIds)}>
                    {copy.retry}
                </Button>
            ) : (
                <Button icon={Download} pending={download.isPending} disabledReason={state?.status === "ready" ? undefined : pluralize(settlementIds.length, copy.preparing)} onPress={save}>
                    {copy.download}
                </Button>
            )}
        </>
    );

    return (
        <Dialog isOpen onOpenChange={(open) => (open ? undefined : onClose())} title={copy.title} width="sm" footer={footer}>
            <div aria-live="polite" className="flex flex-col gap-2 text-sm">
                {failed ? <p className="text-error">{failure ? errorMessage(failure) : copy.failed}</p> : null}
                {!failed && state?.status === "ready" ? <p className="text-text">{copy.ready}</p> : null}
                {!failed && state?.status !== "ready" ? (
                    <>
                        <ProgressLine value={state?.progress} className="bg-border" />
                        <p className="text-text-secondary">{pluralize(settlementIds.length, copy.preparing)}</p>
                        {settlementIds.length > EXPORT_RULES.instantRows ? <p className="text-text-muted text-xs text-pretty">{copy.background}</p> : null}
                    </>
                ) : null}
            </div>
        </Dialog>
    );
}
