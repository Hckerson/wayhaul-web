"use client";
import { useState } from "react";
import TenderSequenceEditor from "@/components/common/tender-sequence-editor";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import Combobox from "@/components/ui/combobox";
import Drawer from "@/components/ui/drawer";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import RadioGroup from "@/components/ui/radio-group";
import type { FleetPlaceDto, PreferredCarrierDto, TenderRuleDto } from "@/lib/contract/schemas";
import { RULES_COPY } from "@/lib/data/tenders/copy";
import { useTenderRuleActions, useTenderRules } from "@/lib/hooks/use-tender-rules";
import { TENDER, TENDER_FALLBACKS } from "@/lib/tenders/constants";
import { draftOf, laneLabel, placeText, placeValue, ruleForLane, ruleProblems } from "@/lib/tenders/view";
import type { TenderRuleDraft } from "@/lib/types";
import { errorMessage, failureFrom, staleText } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    rule: TenderRuleDto | null;
    roster: readonly PreferredCarrierDto[];
    places: readonly FleetPlaceDto[];
    onClose: () => void;
    onOpenRule: (rule: TenderRuleDto) => void;
}

const copy = RULES_COPY.editor;
const FALLBACKS = TENDER_FALLBACKS.map((value) => ({ value, label: copy.fallbackOptions[value] }));

export default function TenderRuleEditor({ rule, roster, places, onClose, onOpenRule }: Props) {
    const [draft, setDraft] = useState<TenderRuleDraft>(() => draftOf(rule));
    const [tried, setTried] = useState(false);
    const [stale, setStale] = useState<string | null>(null);
    const rules = useTenderRules();
    const { save } = useTenderRuleActions();
    const announce = useAnnounce();
    const problems = ruleProblems(draft);
    const shown = tried ? problems : { lane: undefined, sequence: undefined, window: undefined };
    const failure = failureFrom(save.error);
    const existing = failure?.errorClass === "conflict" && draft.origin && draft.destination ? ruleForLane(rules.data ?? [], draft.origin, draft.destination) : null;
    const placeOptions = places.map((place) => ({ value: placeValue(place), label: placeText(place) }));
    const placeOf = (value: string | null) => places.find((place) => placeValue(place) === value) ?? null;
    const set = (next: Partial<TenderRuleDraft>) => setDraft((current) => ({ ...current, ...next }));

    const submit = async () => {
        setTried(true);
        if (problems.lane || problems.sequence || problems.window || !draft.origin || !draft.destination) return;
        const shared = { carrierIds: draft.carrierIds, windowMinutes: Number(draft.windowMinutes), fallback: draft.fallback };
        const lane = laneLabel(draft.origin, draft.destination);
        try {
            await save.mutateAsync(draft.ruleId ? { ruleId: draft.ruleId, input: { ...shared, version: draft.version } } : { ruleId: null, input: { ...shared, origin: draft.origin, destination: draft.destination } });
            announce({ message: fillTemplate(RULES_COPY.saved, { lane }) });
            onClose();
        } catch (error) {
            const stalled = failureFrom(error);
            if (stalled?.errorClass !== "precondition") return;
            const latest = (await rules.refetch()).data?.find((candidate) => candidate.id === draft.ruleId);
            if (latest) set({ version: latest.version });
            setStale(staleText(stalled, errorMessage(stalled), copy.stale));
        }
    };

    const footer = (
        <div className="flex items-center justify-between gap-2">
            <Button tone="ghost" size="sm" onPress={onClose}>
                {copy.cancel}
            </Button>
            <Button size="sm" pending={save.isPending} pendingLabel={copy.saving} onPress={() => void submit()}>
                {copy.save}
            </Button>
        </div>
    );

    return (
        <Drawer isOpen onOpenChange={(open) => (open ? undefined : onClose())} title={rule ? copy.edit : copy.create} side="right" width="md" footer={footer}>
            <div className="flex flex-col gap-4 p-4">
                {stale ? <p className="border-signal-warning-edge bg-signal-warning-wash text-text border px-3 py-2 text-xs text-pretty">{stale}</p> : null}
                {failure && failure.errorClass !== "precondition" ? (
                    <div role="alert" className="text-error flex flex-wrap items-center gap-2 text-xs">
                        <span>{existing ? copy.duplicateLane : errorMessage(failure)}</span>
                        {existing ? (
                            <Button tone="link" size="inline" onPress={() => onOpenRule(existing)}>
                                {copy.openExisting}
                            </Button>
                        ) : null}
                    </div>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2">
                    {(["origin", "destination"] as const).map((end) => (
                        <Field key={end} id={`tender-rule-${end}`} label={copy[end]} error={end === "destination" ? shown.lane : undefined}>
                            {(control) => (
                                <Combobox
                                    {...control}
                                    options={placeOptions}
                                    value={draft[end] ? placeValue(draft[end]) : null}
                                    onChange={(value) => set(end === "origin" ? { origin: placeOf(value) } : { destination: placeOf(value) })}
                                    placeholder={copy.placePlaceholder}
                                    isDisabled={rule !== null}
                                />
                            )}
                        </Field>
                    ))}
                </div>
                <Field id="tender-rule-sequence" label={copy.sequence} hint={copy.sequenceHint} error={shown.sequence}>
                    {() => <TenderSequenceEditor carrierIds={draft.carrierIds} roster={roster} onChange={(carrierIds) => set({ carrierIds })} />}
                </Field>
                <Field id="tender-rule-window" label={copy.window} hint={fillTemplate(copy.windowHint, { min: String(TENDER.window.min), max: String(TENDER.window.max) })} error={shown.window}>
                    {(control) => <Input {...control} inputMode="numeric" value={draft.windowMinutes} onChange={(event) => set({ windowMinutes: event.target.value })} />}
                </Field>
                <RadioGroup legend={copy.fallback} options={FALLBACKS} value={draft.fallback} onChange={(fallback) => set({ fallback })} />
            </div>
        </Drawer>
    );
}
