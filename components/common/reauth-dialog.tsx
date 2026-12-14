"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import SegmentedControl from "@/components/ui/segmented-control";
import { mfaProblems } from "@/lib/auth/mfa";
import { REAUTH_COPY } from "@/lib/data/auth/reauth";
import { useCapsLock } from "@/lib/hooks/use-caps-lock";
import { useReauthenticate } from "@/lib/hooks/use-profile";
import type { MfaMethod } from "@/lib/types";
import { errorMessage } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    isOpen: boolean;
    action: string;
    mfa: boolean;
    onClose: () => void;
    onVerified: () => void;
}

const copy = REAUTH_COPY;
const METHODS: readonly MfaMethod[] = ["totp", "backup"];
const METHOD_OPTIONS = METHODS.map((value) => ({ value, label: copy.methods[value] }));
const SECONDS_PER_MINUTE = 60;

export default function ReauthDialog({ isOpen, action, mfa, onClose, onVerified }: Props) {
    const verify = useReauthenticate();
    const caps = useCapsLock();
    const [password, setPassword] = useState("");
    const [method, setMethod] = useState<MfaMethod>("totp");
    const [code, setCode] = useState("");
    const [needsCode, setNeedsCode] = useState(mfa);
    const [problem, setProblem] = useState<string | null>(null);

    const close = () => {
        if (verify.isPending) return;
        setPassword("");
        setCode("");
        setProblem(null);
        onClose();
    };

    const submit = () => {
        if (!password) return setProblem(copy.missingPassword);
        const codeIssue = needsCode ? mfaProblems(method, code)[0] : undefined;
        if (codeIssue) return setProblem(codeIssue.message);
        setProblem(null);
        verify.mutate(
            { password, ...(needsCode ? { method, code: code.trim() } : {}) },
            {
                onSuccess: (result) => {
                    if (result.ok) {
                        setPassword("");
                        setCode("");
                        return onVerified();
                    }
                    if (result.codeRequired) return setNeedsCode(true);
                    if (result.errorClass === "rate-limit") return setProblem(fillTemplate(copy.locked, { minutes: String(Math.ceil((result.retryAfter ?? SECONDS_PER_MINUTE) / SECONDS_PER_MINUTE)) }));
                    const remaining = result.attemptsRemaining;
                    setProblem(remaining === undefined ? errorMessage(result) : `${needsCode ? copy.wrongCode : copy.wrongPassword} ${pluralize(remaining, copy.attempts)}`);
                },
            },
        );
    };

    return (
        <Dialog
            isOpen={isOpen}
            onOpenChange={(open) => (open ? undefined : close())}
            title={copy.title}
            description={fillTemplate(copy.reason, { action })}
            dismissable={!verify.isPending}
            width="sm"
            footer={
                <>
                    <Button tone="ghost" isDisabled={verify.isPending} onPress={close}>
                        {copy.cancel}
                    </Button>
                    <Button tone="ink" pending={verify.isPending} pendingLabel={copy.verifying} onPress={submit}>
                        {copy.confirm}
                    </Button>
                </>
            }
        >
            <form
                noValidate
                aria-busy={verify.isPending}
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="flex flex-col gap-3"
            >
                <Field id="reauth-password" label={copy.password} hint={caps.on ? copy.caps : undefined}>
                    {(control) => <Input {...control} type="password" autoComplete="current-password" autoFocus value={password} onKeyUp={caps.track} onChange={(event) => setPassword(event.target.value)} />}
                </Field>
                {needsCode ? (
                    <>
                        <SegmentedControl label={copy.method} options={METHOD_OPTIONS} value={method} onChange={setMethod} size="sm" className="self-start" />
                        <Field id="reauth-code" label={method === "totp" ? copy.code : copy.backup}>
                            {(control) => <Input {...control} inputMode={method === "totp" ? "numeric" : "text"} autoComplete="one-time-code" value={code} onChange={(event) => setCode(event.target.value)} className="max-w-48 font-mono" />}
                        </Field>
                    </>
                ) : null}
                {problem ? (
                    <p role="alert" className="text-error text-xs">
                        {problem}
                    </p>
                ) : null}
                <button type="submit" hidden />
            </form>
        </Dialog>
    );
}
