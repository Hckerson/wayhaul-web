"use client";
import Link from "next/link";
import SectionState from "@/components/common/section-state";
import Panel from "@/components/ui/panel";
import { appRoutes } from "@/lib/app-routes";
import { CLAIMS } from "@/lib/claims/constants";
import { claimDay } from "@/lib/claims/view";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { useClaims } from "@/lib/hooks/use-claims";
import { FOCUS_RING } from "@/lib/ui/constants";
import { formatMoney } from "@/lib/utils/currency";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

const copy = CLAIMS_COPY.waiting;

export default function ClaimWaiting() {
    const query = useClaims({ turn: "mine" });

    return (
        <Panel label={copy.label}>
            <SectionState
                label={copy.label}
                query={query}
                isEmpty={(list) => list.items.length === 0}
                empty={<p className="text-text-secondary text-sm">{fillTemplate(copy.empty, { time: query.data ? dateFormatter(query.data.checkedAt, CLAIMS.timeFormat) : "" })}</p>}
            >
                {(list) => (
                    <ul className="divide-border-light flex flex-col divide-y">
                        {list.items.map((claim) => (
                            <li key={claim.id}>
                                <Link href={`${appRoutes.claim(claim.id)}#exchange`} className={`flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-2 text-sm hover:underline ${FOCUS_RING}`}>
                                    <span className="text-text">
                                        <span className="font-mono">{claim.id}</span> · {CLAIMS_COPY.types[claim.type]} · <span className="font-mono">{claim.loadId}</span>
                                    </span>
                                    <span className="text-signal-warning text-xs">
                                        {formatMoney(claim.amountCents, claim.currency)} · {claim.turn ? claimDay(claim.turn.deadline) : ""}
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </SectionState>
        </Panel>
    );
}
