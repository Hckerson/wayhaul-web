"use client";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import Select from "@/components/ui/select";
import TextArea from "@/components/ui/text-area";
import { appRoutes } from "@/lib/app-routes";
import type { RequesterContextDto } from "@/lib/contract/schemas";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { useViewAs } from "@/lib/hooks/use-tickets";
import { SUPPORT_CONSOLE } from "@/lib/support/constants";
import { refusalText } from "@/lib/utils/refusal-text";

interface Props {
    reference: string;
    members: RequesterContextDto["members"];
    writeConsent: boolean;
    open: boolean;
    onClose: () => void;
}

const copy = SUPPORT_CONSOLE_COPY.viewAs;

export default function ViewAsDialog({ reference, members, writeConsent, open, onClose }: Props) {
    const start = useViewAs(reference);
    const client = useQueryClient();
    const [member, setMember] = useState<string | null>(members[0]?.id ?? null);
    const [reason, setReason] = useState("");
    const [missing, setMissing] = useState<"member" | "reason" | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const options = members.map(({ id, name, roles }) => ({ value: id, label: `${name} · ${roles.join(", ")}` }));

    const confirm = () => {
        if (!member) return setMissing("member");
        if (!reason.trim()) return setMissing("reason");
        setProblem(null);
        start.mutate(
            { memberId: member, reason: reason.trim() },
            {
                onSuccess: () => {
                    client.clear();
                    window.location.assign(appRoutes.dashboard());
                },
                onError: (error) => setProblem(refusalText(error)),
            },
        );
    };

    return (
        <ConfirmDialog
            isOpen={open}
            onOpenChange={(next) => {
                if (!next) onClose();
            }}
            title={copy.title}
            consequence={`${copy.consequence} ${writeConsent ? SUPPORT_CONSOLE_COPY.ticket.consent : SUPPORT_CONSOLE_COPY.ticket.noConsent}`}
            confirmLabel={copy.start}
            cancelLabel={copy.cancel}
            onConfirm={confirm}
            pending={start.isPending}
            error={problem ?? undefined}
        >
            <div className="flex flex-col gap-3">
                <Field id="view-as-member" label={copy.member} error={missing === "member" ? copy.memberMissing : undefined}>
                    {(control) => <Select {...control} options={options} value={member} onChange={setMember} isRequired />}
                </Field>
                <Field id="view-as-reason" label={copy.reason} error={missing === "reason" ? copy.reasonMissing : undefined}>
                    {(control) => (
                        <TextArea
                            {...control}
                            rows={3}
                            maxLength={SUPPORT_CONSOLE.reasonMax}
                            value={reason}
                            onChange={(event) => {
                                setReason(event.target.value);
                                setMissing(null);
                            }}
                        />
                    )}
                </Field>
            </div>
        </ConfirmDialog>
    );
}
