import Panel from "@/components/ui/panel";
import { claimDay } from "@/lib/claims/view";
import type { ClaimDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { CLAIM_DETAIL_COPY } from "@/lib/data/claims/detail-copy";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    history: ClaimDto["history"];
}

const copy = CLAIM_DETAIL_COPY.history;

export default function ClaimHistory({ history }: Props) {
    return (
        <Panel label={copy.label}>
            <ol className="flex flex-col gap-1.5 text-xs">
                {history.map((entry) => (
                    <li key={`${entry.status}-${entry.at}`} className="text-text-secondary">
                        {fillTemplate(copy.entry, { status: CLAIMS_COPY.status[entry.status], name: entry.by, date: claimDay(entry.at) })}
                    </li>
                ))}
            </ol>
        </Panel>
    );
}
