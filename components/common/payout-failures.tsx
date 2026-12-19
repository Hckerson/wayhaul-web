"use client";
import { nanoid } from "nanoid";
import { useState } from "react";
import LiveSection from "@/components/common/live-section";
import PayoutFailureRow from "@/components/common/payout-failure-row";
import PayoutRetryDialog from "@/components/common/payout-retry-dialog";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import type { PayoutFailureDto } from "@/lib/contract/schemas";
import { FINANCE_COPY } from "@/lib/data/finance/copy";
import { usePayoutFailures, useRetryPayout } from "@/lib/hooks/use-finance";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";
import { refusalText } from "@/lib/utils/refusal-text";

const copy = FINANCE_COPY.payouts;

export default function PayoutFailures() {
    const query = usePayoutFailures();
    const retry = useRetryPayout();
    const announce = useAnnounce();
    const [target, setTarget] = useState<{ failure: PayoutFailureDto; key: string } | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const items = query.data?.pages.flatMap((page) => page.items) ?? [];
    const total = query.data?.pages[0]?.total ?? 0;

    const open = (failure: PayoutFailureDto) => {
        setProblem(null);
        setTarget({ failure, key: nanoid() });
    };

    const confirm = () => {
        if (!target) return;
        const { failure, key } = target;
        retry.mutate(
            { settlementId: failure.settlementId, idempotencyKey: key },
            {
                onSuccess: () => {
                    setTarget(null);
                    announce({ message: fillTemplate(copy.retried, { amount: formatMoney(failure.amountCents, failure.currency), payee: failure.payee }) });
                },
                onError: (error) => setProblem(refusalText(error)),
            },
        );
    };

    return (
        <Panel label={copy.label} aside={query.data ? <span className="text-text-muted text-xs tabular-nums">{pluralize(total, copy.count)}</span> : null}>
            <LiveSection label={copy.label} query={query}>
                {() =>
                    items.length === 0 ? (
                        <p className="text-text-secondary">{copy.empty}</p>
                    ) : (
                        <div className="flex flex-col gap-2">
                            <ul className="flex flex-col">
                                {items.map((failure) => (
                                    <PayoutFailureRow key={failure.settlementId} failure={failure} onRetry={open} />
                                ))}
                            </ul>
                            {query.hasNextPage ? (
                                <Button tone="ghost" size="sm" className="self-start" pending={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()}>
                                    {FINANCE_COPY.more}
                                </Button>
                            ) : null}
                        </div>
                    )
                }
            </LiveSection>
            <PayoutRetryDialog failure={target?.failure ?? null} pending={retry.isPending} error={problem} onClose={() => setTarget(null)} onConfirm={confirm} />
        </Panel>
    );
}
