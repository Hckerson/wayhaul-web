"use client";
import { nanoid } from "nanoid";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import type { AmendmentDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import type { useDecideAmendment } from "@/lib/hooks/use-loads";
import { LOAD_BOARD } from "@/lib/load-board/constants";
import { decisionProblem } from "@/lib/loads/amendments";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    amendment: AmendmentDto;
    carrier: string;
    accept: ReturnType<typeof useDecideAmendment>["accept"];
    locked: boolean;
}

const { decision: copy } = AMENDMENT_COPY;

export default function AmendmentAccept({ amendment, carrier, accept, locked }: Props) {
    const nameId = useId();
    const [key] = useState(() => nanoid());
    const [name, setName] = useState("");
    const [attested, setAttested] = useState(false);
    const [checked, setChecked] = useState(false);
    const blocked = amendment.blockedReason ? copy.blocked[amendment.blockedReason] : undefined;
    const rejected = !blocked && accept.isError && failureFrom(accept.error)?.errorClass === "validation";
    const problem = accept.isError ? decisionProblem(accept.error) : null;
    const disabled = locked || Boolean(blocked);

    const submit = () => {
        setChecked(true);
        if (attested && name.trim()) accept.mutate({ version: amendment.version, signerName: name, attested, idempotencyKey: key });
    };

    return (
        <div className="flex flex-col gap-3">
            <Checkbox isSelected={attested} onChange={setAttested} invalid={checked && !attested} isDisabled={disabled}>
                {fillTemplate(copy.attest, { carrier })}
            </Checkbox>
            {checked && !attested ? <p className="text-error text-xs">{copy.attestMissing}</p> : null}
            <Field id={nameId} label={copy.signerLabel} hint={copy.signerHint} error={rejected ? copy.nameRejected : checked && !name.trim() ? copy.nameMissing : undefined}>
                {(control) => <Input {...control} value={name} maxLength={LOAD_BOARD.signerMax} autoComplete="name" disabled={disabled} onChange={(event) => setName(event.target.value)} />}
            </Field>
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            <Button tone="accent" size="wide" pending={accept.isPending} pendingLabel={copy.accepting} disabledReason={blocked} isDisabled={locked} onPress={submit}>
                {copy.accept}
            </Button>
        </div>
    );
}
