"use client";
import { nanoid } from "nanoid";
import { useState } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import TextArea from "@/components/ui/text-area";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { useTicketActions } from "@/lib/hooks/use-ticket-actions";
import { SUPPORT_CONSOLE } from "@/lib/support/constants";
import { refusalText } from "@/lib/utils/refusal-text";

interface Props {
    reference: string;
}

const copy = SUPPORT_CONSOLE_COPY.note;

export default function TicketNoteForm({ reference }: Props) {
    const { note } = useTicketActions(reference);
    const announce = useAnnounce();
    const [body, setBody] = useState("");
    const [problem, setProblem] = useState<string | null>(null);

    const add = () => {
        if (!body.trim()) return;
        setProblem(null);
        note.mutate(
            { clientId: nanoid(), body: body.trim() },
            {
                onSuccess: () => {
                    setBody("");
                    announce({ message: copy.added });
                },
                onError: (error) => setProblem(refusalText(error)),
            },
        );
    };

    return (
        <div className="border-border flex flex-col gap-2 border-t pt-3">
            <Field id={`ticket-note-${reference}`} label={copy.label} hint={copy.hint} error={problem ?? undefined}>
                {(control) => <TextArea {...control} rows={2} maxLength={SUPPORT_CONSOLE.noteMax} value={body} onChange={(event) => setBody(event.target.value)} />}
            </Field>
            <Button tone="outline" size="sm" className="self-start" isDisabled={!body.trim()} pending={note.isPending} pendingLabel={copy.adding} onPress={add}>
                {copy.add}
            </Button>
        </div>
    );
}
