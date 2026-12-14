"use client";
import Button from "@/components/ui/button";
import type { ComplianceItemDto } from "@/lib/contract/schemas";
import { REVIEW_COPY } from "@/lib/data/carrier-onboarding/step-copy";
import type { CarrierStepId } from "@/lib/types";

interface Props {
    items: readonly ComplianceItemDto[];
    readOnly: boolean;
    onFix: (step: CarrierStepId) => void;
}

const copy = REVIEW_COPY;

export default function CarrierReviewItems({ items, readOnly, onFix }: Props) {
    if (!items.length) return <p className="text-text-secondary text-xs">{copy.ready}</p>;

    return (
        <div className="flex flex-col gap-2">
            <h3 className="haulr-label text-text-muted">{copy.outstanding}</h3>
            <ul className="border-border flex flex-col border-t text-xs">
                {items.map((item) => (
                    <li key={item.key} className="border-border flex flex-wrap items-center justify-between gap-3 border-b py-2">
                        <span className="flex flex-col gap-0.5">
                            <span className="text-text">{copy.items[item.key]}</span>
                            {item.reason ? <span className="text-text-secondary text-pretty">{item.reason}</span> : null}
                        </span>
                        {readOnly ? null : (
                            <Button tone="outline" size="sm" onPress={() => onFix(item.step)}>
                                {copy.fix}
                            </Button>
                        )}
                    </li>
                ))}
            </ul>
        </div>
    );
}
