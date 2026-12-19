"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import CopyButton from "@/components/ui/copy-button";
import Dialog from "@/components/ui/dialog";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import type { MfaBackupCodesDto, MfaEnrolmentDto } from "@/lib/contract/schemas";
import { QUIET_LINK } from "@/lib/auth/constants";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";
import { useMfa } from "@/lib/hooks/use-security";
import { SETTINGS } from "@/lib/settings/constants";
import { refusalText } from "@/lib/utils/refusal-text";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";
import { confirmMfaSchema } from "@/lib/validations/settings";

interface Props {
    enrolment: MfaEnrolmentDto | null;
    onClose: () => void;
    onEnrolled: (result: MfaBackupCodesDto) => void;
}

const copy = SETTINGS_COPY.enrol;
const SECRET_GROUP = /(.{4})(?!$)/g;

export default function SettingsMfaEnrol({ enrolment, onClose, onEnrolled }: Props) {
    const { confirm } = useMfa();
    const [code, setCode] = useState("");
    const [problem, setProblem] = useState<string | null>(null);

    const close = () => {
        if (confirm.isPending) return;
        setCode("");
        setProblem(null);
        onClose();
    };

    const submit = () => {
        if (!enrolment) return;
        const parsed = confirmMfaSchema.safeParse({ enrolmentId: enrolment.enrolmentId, code });
        if (!parsed.success) return setProblem(copy.invalid);
        setProblem(null);
        confirm.mutate(parsed.data, {
            onSuccess: (result) => {
                setCode("");
                onEnrolled(result);
            },
            onError: (error) => setProblem(refusalText(error)),
        });
    };

    return (
        <Dialog
            isOpen={enrolment !== null}
            onOpenChange={(open) => (open ? undefined : close())}
            title={copy.title}
            description={copy.scan}
            dismissable={!confirm.isPending}
            width="sm"
            footer={
                <>
                    <Button tone="ghost" isDisabled={confirm.isPending} onPress={close}>
                        {copy.cancel}
                    </Button>
                    <Button tone="ink" pending={confirm.isPending} pendingLabel={copy.confirming} onPress={submit}>
                        {copy.confirm}
                    </Button>
                </>
            }
        >
            {enrolment ? (
                <form
                    noValidate
                    aria-busy={confirm.isPending}
                    onSubmit={(event) => {
                        event.preventDefault();
                        submit();
                    }}
                    className="flex flex-col gap-3 text-sm"
                >
                    <div className="border-border flex flex-col gap-2 border p-3">
                        <span className="haulr-label text-text-muted">{copy.secret}</span>
                        <code className="text-text font-mono text-sm break-all">{enrolment.secret.replace(SECRET_GROUP, "$1 ")}</code>
                        <div className="flex flex-wrap items-center gap-3">
                            <CopyButton value={enrolment.secret} label={copy.copy} done={copy.copied} />
                            <a href={enrolment.otpauthUrl} className={QUIET_LINK}>
                                {copy.open}
                            </a>
                        </div>
                    </div>
                    <Field id="settings-mfa-code" label={copy.code} hint={copy.codeHint} error={problem ?? undefined}>
                        {(control) => <Input {...control} inputMode="numeric" autoComplete="one-time-code" autoFocus value={code} onChange={(event) => setCode(event.target.value)} className="max-w-40 font-mono" />}
                    </Field>
                    <p className="text-text-muted text-xs">{fillTemplate(copy.expires, { time: dateFormatter(enrolment.expiresAt, SETTINGS.timeFormat) })}</p>
                    <button type="submit" hidden />
                </form>
            ) : null}
        </Dialog>
    );
}
