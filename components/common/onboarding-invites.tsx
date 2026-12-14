"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import RadioGroup from "@/components/ui/radio-group";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { MemberInvitationSentDto } from "@/lib/contract/schemas";
import { TEAM_COPY } from "@/lib/data/onboarding/step-copy";
import { useMemberInvite } from "@/lib/hooks/use-onboarding";
import { MEMBER_ROLES } from "@/lib/onboarding/constants";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { inviteMemberSchema } from "@/lib/validations/onboarding";

interface Props {
    sent: readonly MemberInvitationSentDto[];
    onSent: (invitation: MemberInvitationSentDto) => void;
}

type MemberRole = (typeof MEMBER_ROLES)[number];

const copy = TEAM_COPY;
const ROLE_OPTIONS = MEMBER_ROLES.map((value) => ({
    value,
    label: copy.roles[value],
}));

export default function OnboardingInvites({ sent, onSent }: Props) {
    const invite = useMemberInvite();
    const announce = useAnnounce();
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<MemberRole>("shipper.member");
    const [problem, setProblem] = useState<string | null>(null);

    const send = () => {
        const parsed = inviteMemberSchema.safeParse({
            email: email.trim(),
            role,
        });
        if (!parsed.success) return setProblem(copy.invalid);
        setProblem(null);
        invite.mutate(parsed.data, {
            onSuccess: (invitation) => {
                onSent(invitation);
                setEmail("");
                announce({
                    message: fillTemplate(copy.sent, {
                        email: invitation.email,
                        role: copy.roleNames[invitation.role],
                    }),
                });
            },
            onError: (cause) => {
                const failure = failureFrom(cause);
                if (failure?.errorClass === "conflict") return setProblem(fillTemplate(copy.taken, { email: parsed.data.email }));
                setProblem(failure && failure.errorClass !== "validation" ? errorMessage(failure) : copy.invalid);
            },
        });
    };

    return (
        <section aria-labelledby="onboarding-invites" className="flex flex-col gap-3">
            <h3 id="onboarding-invites" className="haulr-label text-text-muted">
                {copy.inviteTitle}
            </h3>
            <Field id="onboarding-team-email" label={copy.email} error={problem ?? undefined}>
                {(control) => <Input {...control} type="email" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} />}
            </Field>
            <RadioGroup legend={copy.role} options={ROLE_OPTIONS} value={role} onChange={setRole} columns={2} />
            <div>
                <Button tone="outline" onPress={send} pending={invite.isPending}>
                    {copy.invite}
                </Button>
            </div>
            {sent.length ? (
                <ul aria-label={copy.sentList} className="border-border flex flex-col border-t text-xs">
                    {sent.map((invitation) => (
                        <li key={invitation.email} className="border-border flex justify-between gap-3 border-b py-2">
                            <span className="text-text truncate">{invitation.email}</span>
                            <span className="text-text-muted">{copy.roleNames[invitation.role]}</span>
                        </li>
                    ))}
                </ul>
            ) : null}
        </section>
    );
}
