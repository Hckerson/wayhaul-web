import { Edit, TrashCan } from "@carbon/icons-react";
import IconButton from "@/components/ui/icon-button";
import type { TenderRuleDto } from "@/lib/contract/schemas";
import { RULES_COPY, TENDER_COPY } from "@/lib/data/tenders/copy";
import { laneLabel } from "@/lib/tenders/view";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    rule: TenderRuleDto;
    admin: boolean;
    onEdit: () => void;
    onDelete: () => void;
}

const copy = RULES_COPY;

export default function TenderRuleRow({ rule, admin, onEdit, onDelete }: Props) {
    const lane = laneLabel(rule.origin, rule.destination);

    return (
        <div className="flex flex-col gap-2 py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-text text-sm font-medium">{lane}</p>
                <div className="flex items-center gap-3">
                    <span className="text-text-muted text-xs">{`${fillTemplate(copy.window, { minutes: String(rule.windowMinutes) })} · ${copy.fallback[rule.fallback]}`}</span>
                    {admin ? (
                        <span className="flex items-center">
                            <IconButton label={fillTemplate(copy.edit, { lane })} icon={Edit} tone="ghost" size="sm" onPress={onEdit} />
                            <IconButton label={fillTemplate(copy.delete, { lane })} icon={TrashCan} tone="ghost" size="sm" onPress={onDelete} />
                        </span>
                    ) : null}
                </div>
            </div>
            <ol className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {rule.sequence.map((step, index) => (
                    <li key={step.carrier.id} className={step.eligible ? "text-text-secondary" : "text-signal-warning"}>
                        <span className="text-text-muted font-mono tabular-nums">{`${index + 1}. `}</span>
                        {step.eligible ? step.carrier.name : fillTemplate(TENDER_COPY.choice.skippedCarrier, { name: step.carrier.name, reason: step.ineligibleReason ?? "" })}
                    </li>
                ))}
            </ol>
        </div>
    );
}
