"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import RadioGroup from "@/components/ui/radio-group";
import { standInBank, standInCard } from "@/lib/billing/processor";
import { PROCESSOR_COPY } from "@/lib/data/onboarding/step-copy";

type Kind = "card" | "ach";

interface Props {
    methodTypes: readonly Kind[];
    payout: boolean;
    pending: boolean;
    onConfirm: (processorMethodId: string) => void;
}

const copy = PROCESSOR_COPY;
const KIND_OPTIONS = [
    { value: "card", label: copy.card },
    { value: "ach", label: copy.bank },
] as const;

export default function ProcessorStandIn({ methodTypes, payout, pending, onConfirm }: Props) {
    const [kind, setKind] = useState<Kind>(methodTypes[0] ?? "card");
    const [card, setCard] = useState({ number: "", expiry: "", cvc: "" });
    const [bank, setBank] = useState({
        routing: "",
        account: "",
        authorised: false,
    });
    const [shown, setShown] = useState(false);
    const cardCheck = standInCard(card.number, card.expiry, card.cvc);
    const bankCheck = standInBank(bank.routing, bank.account, payout || bank.authorised);
    const error = (bad: boolean) => (shown && bad ? copy.invalid : undefined);

    const confirm = () => {
        setShown(true);
        const methodId = kind === "card" ? cardCheck.methodId : bankCheck.methodId;
        if (methodId) onConfirm(methodId);
    };

    return (
        <div className="border-border flex flex-col gap-3 border border-dashed p-3">
            <div className="flex flex-col gap-1">
                <p className="haulr-label text-text-muted">{copy.standIn}</p>
                <p className="text-text-muted text-xs text-pretty">{copy.standInHint}</p>
            </div>
            <RadioGroup legend={copy.title} options={KIND_OPTIONS.filter(({ value }) => methodTypes.includes(value))} value={kind} onChange={setKind} columns={2} />
            {kind === "card" ? (
                <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
                    <Field id="processor-card-number" label={copy.cardNumber} error={error(cardCheck.invalid.number)}>
                        {(control) => (
                            <Input
                                {...control}
                                inputMode="numeric"
                                autoComplete="cc-number"
                                value={card.number}
                                onChange={(event) =>
                                    setCard({
                                        ...card,
                                        number: event.target.value,
                                    })
                                }
                            />
                        )}
                    </Field>
                    <Field id="processor-card-expiry" label={copy.expiry} error={error(cardCheck.invalid.expiry)}>
                        {(control) => (
                            <Input
                                {...control}
                                autoComplete="cc-exp"
                                value={card.expiry}
                                onChange={(event) =>
                                    setCard({
                                        ...card,
                                        expiry: event.target.value,
                                    })
                                }
                            />
                        )}
                    </Field>
                    <Field id="processor-card-cvc" label={copy.cvc} error={error(cardCheck.invalid.cvc)}>
                        {(control) => (
                            <Input
                                {...control}
                                inputMode="numeric"
                                autoComplete="cc-csc"
                                value={card.cvc}
                                onChange={(event) =>
                                    setCard({
                                        ...card,
                                        cvc: event.target.value,
                                    })
                                }
                            />
                        )}
                    </Field>
                </div>
            ) : (
                <div className="flex flex-col gap-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Field id="processor-bank-routing" label={copy.routing} error={error(bankCheck.invalid.routing)}>
                            {(control) => (
                                <Input
                                    {...control}
                                    inputMode="numeric"
                                    value={bank.routing}
                                    onChange={(event) =>
                                        setBank({
                                            ...bank,
                                            routing: event.target.value,
                                        })
                                    }
                                />
                            )}
                        </Field>
                        <Field id="processor-bank-account" label={copy.account} error={error(bankCheck.invalid.account)}>
                            {(control) => (
                                <Input
                                    {...control}
                                    inputMode="numeric"
                                    value={bank.account}
                                    onChange={(event) =>
                                        setBank({
                                            ...bank,
                                            account: event.target.value,
                                        })
                                    }
                                />
                            )}
                        </Field>
                    </div>
                    {payout ? null : (
                        <Checkbox isSelected={bank.authorised} onChange={(authorised) => setBank({ ...bank, authorised })} invalid={Boolean(error(bankCheck.invalid.authorised))}>
                            {copy.authorise}
                        </Checkbox>
                    )}
                </div>
            )}
            <div>
                <Button tone="outline" onPress={confirm} pending={pending} pendingLabel={copy.opening}>
                    {copy.save}
                </Button>
            </div>
        </div>
    );
}
