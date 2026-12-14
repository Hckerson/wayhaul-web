"use client";
import { useState } from "react";
import ReauthDialog from "@/components/common/reauth-dialog";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { TIME_MS } from "@/lib/constants";
import type { ProfileDto } from "@/lib/contract/schemas";
import { REAUTH_COPY } from "@/lib/data/auth/reauth";
import { PROFILE_COPY } from "@/lib/data/profile/copy";
import { useNow } from "@/lib/hooks/use-now";
import { useChangeEmail } from "@/lib/hooks/use-profile";
import { PROFILE, REAUTH_REQUIRED } from "@/lib/profile/constants";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";
import { changeEmailSchema } from "@/lib/validations/profile";

interface Props {
    profile: ProfileDto;
}

const copy = PROFILE_COPY.email;

export default function ProfileEmail({ profile }: Props) {
    const { change, resend, cancel } = useChangeEmail();
    const announce = useAnnounce();
    const now = useNow();
    const [editing, setEditing] = useState(false);
    const [address, setAddress] = useState("");
    const [problem, setProblem] = useState<string | null>(null);
    const [confirming, setConfirming] = useState(false);
    const pending = profile.pendingEmail;
    const wait = pending && now !== null ? Math.ceil((Date.parse(pending.resendAvailableAt) - now) / TIME_MS.second) : 0;
    const failed = (error: unknown) => {
        const failure = failureFrom(error);
        setProblem(failure ? errorMessage(failure) : null);
    };

    const send = () => {
        const parsed = changeEmailSchema.safeParse({ newEmail: address });
        if (!parsed.success) return setProblem(copy.invalid);
        setProblem(null);
        change.mutate(parsed.data.newEmail, {
            onSuccess: () => {
                setEditing(false);
                setAddress("");
                announce({ message: fillTemplate(copy.requested, { address: parsed.data.newEmail }) });
            },
            onError: (error) => (failureFrom(error)?.message === REAUTH_REQUIRED ? setConfirming(true) : failed(error)),
        });
    };

    return (
        <Panel label={copy.label}>
            <div className="flex flex-col gap-3 text-sm">
                <p className="flex flex-col gap-0.5">
                    <span className="haulr-label text-text-muted">{copy.current}</span>
                    <span className="text-text break-all">{profile.email}</span>
                </p>
                {profile.managedBy ? (
                    <p className="text-text-muted text-xs">{fillTemplate(copy.managed, { provider: profile.managedBy })}</p>
                ) : pending ? (
                    <div className="border-signal-warning flex flex-col gap-2 border-l-2 pl-3">
                        <p role="status" className="text-text-secondary text-xs text-pretty">
                            {fillTemplate(copy.pending, { address: pending.address, time: dateFormatter(pending.requestedAt, PROFILE.timeFormat) })}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            <Button tone="outline" size="sm" isDisabled={wait > 0} pending={resend.isPending} onPress={() => resend.mutate(undefined, { onSuccess: () => announce({ message: fillTemplate(copy.resent, { address: pending.address }) }), onError: failed })}>
                                {wait > 0 ? fillTemplate(copy.resendIn, { seconds: String(wait) }) : copy.resend}
                            </Button>
                            <Button tone="ghost" size="sm" pending={cancel.isPending} onPress={() => cancel.mutate(undefined, { onSuccess: () => announce({ message: fillTemplate(copy.cancelled, { address: profile.email }) }), onError: failed })}>
                                {copy.cancel}
                            </Button>
                        </div>
                    </div>
                ) : editing ? (
                    <form
                        noValidate
                        onSubmit={(event) => {
                            event.preventDefault();
                            send();
                        }}
                        className="flex flex-col gap-3"
                    >
                        <Field id="profile-new-email" label={copy.newLabel} hint={copy.hint} error={problem ?? undefined}>
                            {(control) => <Input {...control} type="email" autoComplete="email" value={address} onChange={(event) => setAddress(event.target.value)} />}
                        </Field>
                        <div className="flex flex-wrap gap-2">
                            <Button type="submit" tone="ink" size="sm" pending={change.isPending} pendingLabel={copy.sending}>
                                {copy.send}
                            </Button>
                            <Button tone="ghost" size="sm" onPress={() => {
                                    setEditing(false);
                                    setProblem(null);
                                }}>
                                {copy.cancelEdit}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <Button tone="outline" size="sm" className="self-start" onPress={() => setEditing(true)}>
                        {copy.change}
                    </Button>
                )}
                {problem && !editing ? (
                    <p role="alert" className="text-error text-xs">
                        {problem}
                    </p>
                ) : null}
            </div>
            <ReauthDialog
                isOpen={confirming}
                action={REAUTH_COPY.actions.email}
                mfa={profile.mfa}
                onClose={() => setConfirming(false)}
                onVerified={() => {
                    setConfirming(false);
                    send();
                }}
            />
        </Panel>
    );
}
