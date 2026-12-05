"use client";
import ButtonLink from "@/components/ui/button-link";
import RadioGroup from "@/components/ui/radio-group";
import { appRoutes } from "@/lib/app-routes";
import type { TenderRuleDto } from "@/lib/contract/schemas";
import { TENDER_COPY } from "@/lib/data/tenders/copy";
import { TENDER_STRATEGIES } from "@/lib/tenders/constants";
import { eligibleSteps, tenderDetail } from "@/lib/tenders/view";
import type { TenderStrategy } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    rule: TenderRuleDto | null;
    value: TenderStrategy;
    onChange: (strategy: TenderStrategy) => void;
}

const copy = TENDER_COPY.choice;

export default function PostTenderChoice({ rule, value, onChange }: Props) {
    if (!rule || eligibleSteps(rule).length === 0) {
        return (
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-text-secondary text-sm text-pretty">{copy.none}</p>
                <ButtonLink href={appRoutes.preferredCarriers()} tone="outline" size="sm">
                    {copy.setUp}
                </ButtonLink>
            </div>
        );
    }

    const options = TENDER_STRATEGIES.map((strategy) => ({ value: strategy, label: copy.options[strategy], detail: tenderDetail(rule, strategy) }));

    return (
        <div className="flex flex-col gap-3">
            <RadioGroup legend={copy.legend} options={options} value={value} onChange={onChange} />
            <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {rule.sequence.map((step, index) => (
                    <li key={step.carrier.id} className={step.eligible ? "text-text-secondary" : "text-signal-warning"}>
                        <span className="text-text-muted font-mono tabular-nums">{`${index + 1}. `}</span>
                        {step.eligible ? step.carrier.name : fillTemplate(copy.skippedCarrier, { name: step.carrier.name, reason: step.ineligibleReason ?? "" })}
                    </li>
                ))}
            </ol>
        </div>
    );
}
