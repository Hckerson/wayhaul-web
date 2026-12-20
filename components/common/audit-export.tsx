"use client";
import { useId, useState } from "react";
import { Download } from "@carbon/icons-react";
import ReauthDialog from "@/components/common/reauth-dialog";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import Panel from "@/components/ui/panel";
import SegmentedControl from "@/components/ui/segmented-control";
import StatusLabel from "@/components/ui/status-label";
import type { AuditFilters, SignalTone } from "@/lib/types";
import type { ExportJobDto } from "@/lib/contract/schemas";
import { auditTime } from "@/lib/audit/view";
import { AUDIT_COPY } from "@/lib/data/audit/copy";
import { REAUTH_COPY } from "@/lib/data/auth/reauth";
import { useAuditExports, useRequestAuditExport } from "@/lib/hooks/use-audit";
import { useExportDownload } from "@/lib/hooks/use-export-job";
import { useProfile } from "@/lib/hooks/use-profile";
import { REAUTH_REQUIRED } from "@/lib/profile/constants";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    filters: AuditFilters;
}

type Format = "csv" | "json";

const copy = AUDIT_COPY.export;
const FORMATS = [
    { value: "csv", label: copy.formats.csv },
    { value: "json", label: copy.formats.json },
] as const satisfies readonly { value: Format; label: string }[];
const TONES = { queued: "info", running: "live", ready: "success", failed: "danger", expired: "muted" } satisfies Record<ExportJobDto["status"], SignalTone>;

export default function AuditExport({ filters }: Props) {
    const reasonId = useId();
    const [format, setFormat] = useState<Format>("csv");
    const [reason, setReason] = useState("");
    const [confirming, setConfirming] = useState(false);
    const [started, setStarted] = useState(false);
    const request = useRequestAuditExport();
    const exports = useAuditExports(true);
    const download = useExportDownload();
    const mfa = useProfile().data?.mfa ?? false;
    const failure = failureFrom(request.error ?? download.error);

    const start = () =>
        request.mutate(
            { format, auditFilters: filters, reason: reason.trim() || undefined },
            {
                onSuccess: () => setStarted(true),
                onError: (error) => setConfirming(failureFrom(error)?.message === REAUTH_REQUIRED),
            },
        );

    return (
        <Panel label={copy.title}>
            <div className="flex flex-col gap-3">
                <p className="text-text-secondary text-xs text-pretty">{copy.intro}</p>
                <SegmentedControl label={copy.format} options={FORMATS} value={format} onChange={setFormat} />
                <Field id={reasonId} label={copy.reason}>
                    {(control) => <Input {...control} size="sm" maxLength={500} placeholder={copy.reasonPlaceholder} value={reason} onChange={(event) => setReason(event.target.value)} />}
                </Field>
                <Button tone="outline" size="sm" icon={Download} className="self-start" pending={request.isPending} onPress={start}>
                    {copy.start}
                </Button>
                <p role="status" className="text-xs">
                    {failure && failure.message !== REAUTH_REQUIRED ? <span className="text-error">{errorMessage(failure)}</span> : started ? <span className="text-text-secondary">{copy.queued}</span> : null}
                </p>
                <h3 className="text-text text-sm">{copy.recent}</h3>
                {exports.data && exports.data.length === 0 ? <p className="text-text-muted text-xs">{copy.none}</p> : null}
                <ul className="flex flex-col">
                    {exports.data?.map((job) => (
                        <li key={job.id} className="border-border flex flex-wrap items-center gap-2 border-b py-2 last:border-b-0">
                            <span className="text-text-secondary min-w-0 flex-1 text-xs">
                                {fillTemplate(copy.row, { format: job.format.toUpperCase(), rows: pluralize(job.rowCount, copy.rows), date: auditTime(job.createdAt) })}
                            </span>
                            <StatusLabel label={copy.status[job.status]} tone={TONES[job.status]} pulse={job.status === "running"} />
                            {job.status === "ready" ? (
                                <Button tone="ghost" size="sm" pending={download.isPending && download.variables === job.id} onPress={() => download.mutate(job.id, { onSuccess: ({ url }) => window.location.assign(url) })}>
                                    {copy.download}
                                </Button>
                            ) : null}
                            {job.status === "expired" || job.status === "failed" ? (
                                <Button tone="ghost" size="sm" onPress={start}>
                                    {copy.reissue}
                                </Button>
                            ) : null}
                        </li>
                    ))}
                </ul>
            </div>
            <ReauthDialog
                isOpen={confirming}
                action={REAUTH_COPY.actions.audit}
                mfa={mfa}
                onClose={() => setConfirming(false)}
                onVerified={() => {
                    setConfirming(false);
                    start();
                }}
            />
        </Panel>
    );
}
