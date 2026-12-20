"use client";
import { useState } from "react";
import ReauthDialog from "@/components/common/reauth-dialog";
import SectionFailure from "@/components/common/section-failure";
import SettingsSessionRow from "@/components/common/settings-session-row";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { SessionDto } from "@/lib/contract/schemas";
import { REAUTH_COPY } from "@/lib/data/auth/reauth";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";
import { useReauthGate } from "@/lib/hooks/use-reauth-gate";
import { useSessions } from "@/lib/hooks/use-security";
import { refusalText } from "@/lib/utils/refusal-text";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    mfa: boolean;
}

const copy = SETTINGS_COPY.sessions;

export default function SettingsSessions({ mfa }: Props) {
    const { query, revoke, revokeOthers } = useSessions();
    const { needsReauth, dialog } = useReauthGate();
    const announce = useAnnounce();
    const [target, setTarget] = useState<SessionDto | null>(null);
    const [confirmingAll, setConfirmingAll] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const sessions = query.data;
    const others = sessions?.filter((session) => !session.current) ?? [];

    const signOut = (session: SessionDto) =>
        revoke.mutate(session.id, {
            onSuccess: () => {
                setTarget(null);
                announce({ message: fillTemplate(copy.revoked, { device: session.device }) });
            },
            onError: (error) => {
                setTarget(null);
                setProblem(refusalText(error));
            },
        });
    const signOutOthers = () =>
        revokeOthers.mutate(undefined, {
            onSuccess: () => {
                setConfirmingAll(false);
                announce({ message: copy.othersDone });
            },
            onError: (error) => {
                setConfirmingAll(false);
                if (!needsReauth(error, REAUTH_COPY.actions.sessions, signOutOthers)) setProblem(refusalText(error));
            },
        });

    if (!sessions) {
        return query.isError ? <SectionFailure label={copy.label} failure={failureFrom(query.error)} onRetry={() => void query.refetch()} /> : <Skeleton lines={4} />;
    }

    return (
        <Panel
            label={copy.label}
            flush
            footer={
                others.length ? (
                    <Button tone="outline" size="sm" pending={revokeOthers.isPending} onPress={() => setConfirmingAll(true)}>
                        {copy.others}
                    </Button>
                ) : undefined
            }
        >
            <ul className="divide-border flex flex-col divide-y">
                {sessions.map((session) => (
                    <SettingsSessionRow key={session.id} session={session} onRevoke={() => {
                            setProblem(null);
                            setTarget(session);
                        }} />
                ))}
            </ul>
            {others.length ? null : <p className="text-text-muted px-4 py-3 text-xs">{copy.none}</p>}
            {problem ? (
                <p role="alert" className="text-error px-4 pb-3 text-xs">
                    {problem}
                </p>
            ) : null}
            <ConfirmDialog
                isOpen={target !== null}
                onOpenChange={(open) => (open ? undefined : setTarget(null))}
                title={fillTemplate(copy.revokeTitle, { device: target?.device ?? "" })}
                consequence={copy.revokeConsequence}
                confirmLabel={copy.revoke}
                cancelLabel={copy.cancel}
                onConfirm={() => (target ? signOut(target) : undefined)}
                pending={revoke.isPending}
                destructive
            />
            <ConfirmDialog
                isOpen={confirmingAll}
                onOpenChange={setConfirmingAll}
                title={copy.othersTitle}
                consequence={copy.othersConsequence}
                confirmLabel={copy.others}
                cancelLabel={copy.cancel}
                onConfirm={signOutOthers}
                pending={revokeOthers.isPending}
                destructive
            />
            <ReauthDialog {...dialog} mfa={mfa} />
        </Panel>
    );
}
