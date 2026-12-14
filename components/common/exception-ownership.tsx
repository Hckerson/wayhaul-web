"use client";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Panel from "@/components/ui/panel";
import Select from "@/components/ui/select";
import TextArea from "@/components/ui/text-area";
import type { ExceptionDto } from "@/lib/contract/schemas";
import { EXCEPTION_ACTION_COPY } from "@/lib/data/ops/exception-action-copy";
import type { useExceptionActions } from "@/lib/hooks/use-exceptions";
import { EXCEPTION_QUEUE } from "@/lib/ops/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    exception: ExceptionDto;
    actions: ReturnType<typeof useExceptionActions>;
    onClaim: () => void;
    onRelease: () => void;
    onHandOff: (agent: string, note: string) => void;
}

const { ownership: copy } = EXCEPTION_ACTION_COPY;

export default function ExceptionOwnership({ exception, actions, onClaim, onRelease, onHandOff }: Props) {
    const agentId = useId();
    const noteId = useId();
    const [handing, setHanding] = useState(false);
    const [agent, setAgent] = useState<string | null>(null);
    const [note, setNote] = useState("");
    const [checked, setChecked] = useState(false);
    const { owner } = exception;
    const agents = exception.handoffAgents.map(({ id, name }) => ({ value: id, label: name }));
    const status = owner ? (owner.mine ? copy.mine : fillTemplate(copy.theirs, { name: owner.name })) : copy.unclaimed;

    const send = () => {
        setChecked(true);
        if (agent && note.trim()) onHandOff(agent, note);
    };

    return (
        <Panel label={copy.label}>
            <p role="status" className="text-text text-xs">
                {status}
            </p>
            <div className="flex flex-wrap gap-2">
                {!owner ? (
                    <Button tone="accent" size="sm" pending={actions.claim.isPending} pendingLabel={copy.claiming} onPress={onClaim}>
                        {copy.claim}
                    </Button>
                ) : null}
                {owner?.mine ? (
                    <>
                        <Button tone="outline" size="sm" pending={actions.release.isPending} pendingLabel={copy.releasing} onPress={onRelease}>
                            {copy.release}
                        </Button>
                        <Button tone="outline" size="sm" aria-expanded={handing} onPress={() => setHanding(!handing)}>
                            {copy.handOff}
                        </Button>
                    </>
                ) : null}
            </div>
            {owner?.mine && handing ? (
                agents.length ? (
                    <div className="border-border flex flex-col gap-3 border-t pt-3">
                        <Select id={agentId} label={copy.agent} options={agents} value={agent} onChange={setAgent} invalid={checked && !agent} />
                        {checked && !agent ? <p className="text-error text-xs">{copy.agentMissing}</p> : null}
                        <Field id={noteId} label={copy.note} hint={copy.noteHint} error={checked && !note.trim() ? copy.noteMissing : undefined}>
                            {(control) => <TextArea {...control} rows={3} value={note} maxLength={EXCEPTION_QUEUE.noteMax} onChange={(event) => setNote(event.target.value)} />}
                        </Field>
                        <Button tone="ink" size="sm" pending={actions.handOff.isPending} pendingLabel={copy.handingOff} onPress={send} className="self-start">
                            {copy.handOff}
                        </Button>
                    </div>
                ) : (
                    <p className="text-text-muted text-xs">{copy.noAgents}</p>
                )
            ) : null}
        </Panel>
    );
}
