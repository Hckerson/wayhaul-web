"use client";
import { nanoid } from "nanoid";
import { useId, useState } from "react";
import SectionState from "@/components/common/section-state";
import Button from "@/components/ui/button";
import DateRangeField from "@/components/ui/date-range-field";
import Field from "@/components/ui/field";
import Panel from "@/components/ui/panel";
import Select from "@/components/ui/select";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { APPROVALS_COPY } from "@/lib/data/approvals/copy";
import { useApprovalDelegations, useDelegationActions } from "@/lib/hooks/use-approvals";
import type { DateRangeValue } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { dayAfter, dayStart, shortDay, todayValue } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

const { delegation: copy } = APPROVALS_COPY;

export default function ApprovalDelegation() {
    const fieldId = useId();
    const delegations = useApprovalDelegations(true);
    const { create, end } = useDelegationActions();
    const announce = useAnnounce();
    const [key, setKey] = useState(nanoid);
    const [today] = useState(todayValue);
    const [delegate, setDelegate] = useState<string | null>(null);
    const [dates, setDates] = useState<DateRangeValue | null>(null);
    const [checked, setChecked] = useState(false);
    const failure = create.isError ? failureFrom(create.error) : null;
    const options = (delegations.data?.eligible ?? []).map(({ id, name }) => ({ value: id, label: name }));

    const save = () => {
        setChecked(true);
        if (!delegate || !dates) return;
        create.mutate(
            { delegateId: delegate, from: dayStart(dates.start), to: dayAfter(dates.end), idempotencyKey: key },
            {
                onSuccess: (saved) => {
                    setKey(nanoid());
                    setDelegate(null);
                    setDates(null);
                    setChecked(false);
                    announce({ message: fillTemplate(copy.saved, { name: saved.delegate.name }) });
                },
            },
        );
    };

    return (
        <Panel label={copy.label}>
            <SectionState label={copy.label} query={delegations}>
                {(list) => (
                    <div className="flex flex-col gap-3">
                        {list.items.length === 0 ? (
                            <p className="text-text-secondary text-xs">{copy.none}</p>
                        ) : (
                            <ul className="flex flex-col gap-2">
                                {list.items.map((item) => (
                                    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                        <span className="text-text">{fillTemplate(item.active ? copy.active : copy.scheduled, { name: item.delegate.name, from: shortDay(item.from), to: shortDay(item.to) })}</span>
                                        <Button
                                            tone="quiet"
                                            size="sm"
                                            aria-label={fillTemplate(copy.endFor, { name: item.delegate.name })}
                                            pending={end.isPending && end.variables === item.id}
                                            onPress={() => end.mutate(item.id, { onSuccess: () => announce({ message: copy.ended }) })}
                                        >
                                            {copy.end}
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        )}
                        <div className="border-border flex flex-col gap-3 border-t pt-3">
                            <Field id={`${fieldId}-delegate`} label={copy.delegate} error={checked && !delegate ? copy.pick : undefined}>
                                {(control) => <Select {...control} options={options} value={delegate} onChange={setDelegate} />}
                            </Field>
                            <Field id={`${fieldId}-dates`} label={copy.dates} error={checked && !dates ? copy.pick : failure ? errorMessage(failure) : undefined}>
                                {(control) => <DateRangeField {...control} value={dates} onChange={setDates} min={today} />}
                            </Field>
                            <Button tone="outline" size="sm" className="self-start" pending={create.isPending} onPress={save}>
                                {copy.save}
                            </Button>
                        </div>
                    </div>
                )}
            </SectionState>
        </Panel>
    );
}
