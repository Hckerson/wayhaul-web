"use client";
import { useState } from "react";
import ReauthDialog from "@/components/common/reauth-dialog";
import SettingsBackupCodes from "@/components/common/settings-backup-codes";
import SettingsMfaEnrol from "@/components/common/settings-mfa-enrol";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Panel from "@/components/ui/panel";
import StatusLabel from "@/components/ui/status-label";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { MfaBackupCodesDto, MfaEnrolmentDto, SecurityDto } from "@/lib/contract/schemas";
import { REAUTH_COPY } from "@/lib/data/auth/reauth";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";
import { useReauthGate } from "@/lib/hooks/use-reauth-gate";
import { useMfa } from "@/lib/hooks/use-security";
import { SETTINGS } from "@/lib/settings/constants";
import { refusalText } from "@/lib/utils/refusal-text";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    security: SecurityDto;
}

const copy = SETTINGS_COPY.mfa;
const action = REAUTH_COPY.actions.mfa;

export default function SettingsMfa({ security }: Props) {
    const { start, regenerate, remove } = useMfa();
    const { needsReauth, dialog } = useReauthGate();
    const announce = useAnnounce();
    const [enrolment, setEnrolment] = useState<MfaEnrolmentDto | null>(null);
    const [codes, setCodes] = useState<readonly string[] | null>(null);
    const [removing, setRemoving] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const { enabled, required, enrolledAt, backupCodesRemaining } = security.mfa;

    const refused = (retry: () => void) => (error: unknown) => {
        if (!needsReauth(error, action, retry)) setProblem(refusalText(error));
    };
    const begin = () => {
        setProblem(null);
        start.mutate(undefined, { onSuccess: setEnrolment, onError: refused(begin) });
    };
    const renew = () => {
        setProblem(null);
        regenerate.mutate(undefined, {
            onSuccess: (result) => {
                setCodes(result.codes);
                announce({ message: SETTINGS_COPY.codes.replaced });
            },
            onError: refused(renew),
        });
    };
    const turnOff = () =>
        remove.mutate(undefined, {
            onSuccess: () => {
                setRemoving(false);
                announce({ message: copy.removed });
            },
            onError: (error) => {
                setRemoving(false);
                refused(() => setRemoving(true))(error);
            },
        });
    const enrolled = (result: MfaBackupCodesDto) => {
        setEnrolment(null);
        setCodes(result.codes);
        announce({ message: SETTINGS_COPY.enrol.on });
    };

    return (
        <Panel label={copy.label} aside={<StatusLabel label={enabled ? copy.on : copy.off} tone={enabled ? "success" : required ? "warning" : "muted"} />}>
            <div className="flex flex-col gap-3 text-sm">
                {enabled ? (
                    <p className="text-text-secondary flex flex-col gap-0.5 text-xs">
                        {enrolledAt ? <span>{fillTemplate(copy.since, { time: dateFormatter(enrolledAt, SETTINGS.timeFormat) })}</span> : null}
                        <span>{pluralize(backupCodesRemaining, copy.codesLeft)}</span>
                        {required ? <span>{copy.requiredOn}</span> : null}
                    </p>
                ) : (
                    <p className={required ? "border-signal-warning text-text-secondary border-l-2 pl-3 text-xs" : "text-text-secondary text-xs"}>{required ? copy.required : copy.offNote}</p>
                )}
                {problem ? (
                    <p role="alert" className="text-error text-xs">
                        {problem}
                    </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                    {enabled ? (
                        <>
                            <Button tone="outline" size="sm" pending={regenerate.isPending} onPress={renew}>
                                {copy.regenerate}
                            </Button>
                            {required ? null : (
                                <Button tone="quiet" size="sm" onPress={() => setRemoving(true)}>
                                    {copy.remove}
                                </Button>
                            )}
                        </>
                    ) : (
                        <Button tone="ink" size="sm" pending={start.isPending} onPress={begin}>
                            {copy.enrol}
                        </Button>
                    )}
                </div>
            </div>
            <SettingsMfaEnrol enrolment={enrolment} onClose={() => setEnrolment(null)} onEnrolled={enrolled} />
            <SettingsBackupCodes codes={codes} onClose={() => setCodes(null)} />
            <ConfirmDialog
                isOpen={removing}
                onOpenChange={setRemoving}
                title={copy.removeTitle}
                consequence={copy.removeConsequence}
                confirmLabel={copy.remove}
                cancelLabel={SETTINGS_COPY.enrol.cancel}
                onConfirm={turnOff}
                pending={remove.isPending}
                destructive
            />
            <ReauthDialog {...dialog} mfa={enabled} />
        </Panel>
    );
}
