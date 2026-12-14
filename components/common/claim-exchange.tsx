import ClaimRespondForm from "@/components/common/claim-respond-form";
import Panel from "@/components/ui/panel";
import { CLAIMS } from "@/lib/claims/constants";
import { turnText } from "@/lib/claims/view";
import type { ClaimDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { CLAIM_DETAIL_COPY } from "@/lib/data/claims/detail-copy";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    claim: ClaimDto;
}

const copy = CLAIM_DETAIL_COPY.exchange;

export default function ClaimExchange({ claim }: Props) {
    return (
        <section id="exchange" className="scroll-mt-24">
            <Panel label={copy.label}>
                <div className="flex flex-col gap-3">
                    {claim.responses.length === 0 ? (
                        <p className="text-text-secondary text-sm">{fillTemplate(copy.empty, { turn: turnText(claim) })}</p>
                    ) : (
                        <ol className="flex flex-col gap-3">
                            {claim.responses.map((response) => (
                                <li key={response.id} className="border-border flex flex-col gap-1 border-l-2 pl-3">
                                    <p className="text-text-muted text-xs">
                                        {fillTemplate(copy.by, {
                                            author: response.author,
                                            role: CLAIMS_COPY.roles[response.role],
                                            time: `${dateFormatter(response.at, CLAIMS.dayFormat)}, ${dateFormatter(response.at, CLAIMS.timeFormat)}`,
                                        })}
                                    </p>
                                    <p className="text-text-secondary max-w-prose text-sm text-pretty whitespace-pre-line">{response.body}</p>
                                </li>
                            ))}
                        </ol>
                    )}
                    {claim.can.respond ? <ClaimRespondForm claim={claim} /> : null}
                </div>
            </Panel>
        </section>
    );
}
