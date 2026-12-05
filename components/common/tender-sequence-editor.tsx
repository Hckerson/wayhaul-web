"use client";
import ReorderControls from "@/components/common/reorder-controls";
import Combobox from "@/components/ui/combobox";
import type { PreferredCarrierDto } from "@/lib/contract/schemas";
import { RULES_COPY } from "@/lib/data/tenders/copy";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    carrierIds: readonly string[];
    roster: readonly PreferredCarrierDto[];
    onChange: (carrierIds: string[]) => void;
}

const copy = RULES_COPY;

const labelsFor = (name: string) => ({
    grab: fillTemplate(copy.reorder.grab, { name }),
    grabbed: fillTemplate(copy.reorder.grabbed, { name }),
    moved: copy.reorder.moved,
    dropped: copy.reorder.dropped,
    cancelled: copy.reorder.cancelled,
    moveUp: fillTemplate(copy.reorder.up, { name }),
    moveDown: fillTemplate(copy.reorder.down, { name }),
    remove: fillTemplate(copy.reorder.remove, { name }),
    removeBlocked: copy.reorder.removeLast,
});

export default function TenderSequenceEditor({ carrierIds, roster, onChange }: Props) {
    const named = (id: string) => roster.find((entry) => entry.carrier.id === id);
    const spare = roster.filter((entry) => !carrierIds.includes(entry.carrier.id));

    const move = (from: number, to: number) => {
        const next = [...carrierIds];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        onChange(next);
    };

    return (
        <div className="flex flex-col gap-2">
            {carrierIds.length > 0 ? (
                <ol className="divide-border border-border flex flex-col divide-y border-y">
                    {carrierIds.map((id, index) => {
                        const entry = named(id);
                        const name = entry?.carrier.name ?? id;
                        return (
                            <li key={id} className="flex items-center justify-between gap-3 py-2">
                                <span className="flex min-w-0 items-baseline gap-2">
                                    <span className="text-text-muted font-mono text-xs tabular-nums">{index + 1}</span>
                                    <span className="flex min-w-0 flex-col">
                                        <span className="text-text text-sm">{name}</span>
                                        {entry && !entry.eligible ? <span className="text-signal-warning text-xs text-pretty">{entry.ineligibleReason}</span> : null}
                                    </span>
                                </span>
                                <ReorderControls
                                    index={index}
                                    total={carrierIds.length}
                                    labels={labelsFor(name)}
                                    removable={carrierIds.length > 1}
                                    onMove={move}
                                    onRemove={() => onChange(carrierIds.filter((candidate) => candidate !== id))}
                                />
                            </li>
                        );
                    })}
                </ol>
            ) : null}
            {spare.length > 0 ? (
                <Combobox
                    label={copy.editor.addCarrier}
                    placeholder={copy.editor.addCarrier}
                    options={spare.map((entry) => ({ value: entry.carrier.id, label: entry.carrier.name, detail: entry.ineligibleReason ?? undefined }))}
                    value={null}
                    onChange={(id) => (id ? onChange([...carrierIds, id]) : undefined)}
                />
            ) : (
                <p className="text-text-muted text-xs">{copy.editor.noneLeft}</p>
            )}
        </div>
    );
}
