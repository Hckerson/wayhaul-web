"use client";
import { nanoid } from "nanoid";
import { useRef, useState } from "react";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Select from "@/components/ui/select";
import TextArea from "@/components/ui/text-area";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { CLAIM_NEXT, CLAIMS } from "@/lib/claims/constants";
import type { ClaimDto } from "@/lib/contract/schemas";
import { CLAIM_DETAIL_COPY } from "@/lib/data/claims/detail-copy";
import { useClaimActions } from "@/lib/hooks/use-claims";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    claim: ClaimDto;
}

type Next = (typeof CLAIM_NEXT)[number];

const copy = CLAIM_DETAIL_COPY.exchange;
const NEXT_OPTIONS = CLAIM_NEXT.map((value) => ({ value, label: copy.nextOptions[value] }));
const MOVED: ReadonlySet<string> = new Set(["precondition", "conflict"]);

export default function ClaimRespondForm({ claim }: Props) {
    const { respond } = useClaimActions(claim.id);
    const announce = useAnnounce();
    const key = useRef(nanoid());
    const [body, setBody] = useState("");
    const [next, setNext] = useState<Next>("none");
    const [problem, setProblem] = useState<string | null>(null);

    const send = () => {
        if (body.trim().length < CLAIMS.noteMin) return setProblem(copy.short);
        setProblem(null);
        respond.mutate(
            { body: body.trim(), documentIds: [], next: next === "none" ? undefined : next, version: claim.version, idempotencyKey: key.current },
            {
                onSuccess: () => {
                    setBody("");
                    setNext("none");
                    key.current = nanoid();
                    announce({ message: copy.sent });
                },
                onError: (error) => {
                    const failure = failureFrom(error);
                    const last = claim.history[claim.history.length - 1];
                    setProblem(failure && MOVED.has(failure.errorClass) ? fillTemplate(copy.changed, { name: failure.changedBy ?? last?.by ?? "" }) : failure ? errorMessage(failure) : null);
                },
            },
        );
    };

    return (
        <form
            noValidate
            onSubmit={(event) => {
                event.preventDefault();
                send();
            }}
            className="border-border flex flex-col gap-3 border-t pt-3"
        >
            <Field id={`claim-respond-${claim.id}`} label={copy.respond} hint={copy.respondHint} error={problem ?? undefined}>
                {(control) => <TextArea {...control} rows={3} maxLength={CLAIMS.noteMax} value={body} onChange={(event) => setBody(event.target.value)} />}
            </Field>
            {claim.viewerRole === "finance" ? <Select label={copy.next} size="sm" options={NEXT_OPTIONS} value={next} onChange={setNext} className="w-64" /> : null}
            <Button type="submit" tone="ink" size="sm" className="self-start" pending={respond.isPending} pendingLabel={copy.sending}>
                {copy.send}
            </Button>
        </form>
    );
}
