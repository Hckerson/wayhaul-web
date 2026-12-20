"use client";
import { useState } from "react";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Field from "@/components/ui/field";
import Select from "@/components/ui/select";
import TextArea from "@/components/ui/text-area";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { HANDOFF_TEAMS, SUPPORT_CONSOLE } from "@/lib/support/constants";
import type { HandOffTeam } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    reference: string | null;
    pending: boolean;
    error: string | null;
    onClose: () => void;
    onHandOff: (team: HandOffTeam, reason: string) => void;
}

const copy = SUPPORT_CONSOLE_COPY.handOff;
const TEAMS = HANDOFF_TEAMS.map((value) => ({ value, label: copy.teams[value] }));

export default function TicketHandOffDialog({ reference, pending, error, onClose, onHandOff }: Props) {
    const [team, setTeam] = useState<HandOffTeam>(HANDOFF_TEAMS[0]);
    const [reason, setReason] = useState("");
    const [missing, setMissing] = useState(false);

    const confirm = () => {
        if (!reason.trim()) return setMissing(true);
        onHandOff(team, reason.trim());
    };

    return (
        <ConfirmDialog
            isOpen={reference !== null}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            title={fillTemplate(copy.title, { reference: reference ?? "" })}
            consequence={copy.consequence}
            confirmLabel={copy.confirm}
            cancelLabel={copy.cancel}
            onConfirm={confirm}
            pending={pending}
            error={error ?? undefined}
        >
            <div className="flex flex-col gap-3">
                <Field id="hand-off-team" label={copy.team}>
                    {(control) => <Select {...control} options={TEAMS} value={team} onChange={setTeam} isRequired />}
                </Field>
                <Field id="hand-off-reason" label={copy.reason} error={missing ? copy.reasonMissing : undefined}>
                    {(control) => (
                        <TextArea
                            {...control}
                            rows={3}
                            maxLength={SUPPORT_CONSOLE.reasonMax}
                            value={reason}
                            onChange={(event) => {
                                setReason(event.target.value);
                                setMissing(false);
                            }}
                        />
                    )}
                </Field>
            </div>
        </ConfirmDialog>
    );
}
