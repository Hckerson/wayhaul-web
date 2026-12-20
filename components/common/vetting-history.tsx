"use client";
import SectionFailure from "@/components/common/section-failure";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import ProgressLine from "@/components/ui/progress-line";
import { actionLabel, changeText, reasonWord, vettingTime } from "@/lib/compliance/view";
import { HISTORY_COPY } from "@/lib/data/compliance/decision-copy";
import { useAuditLog } from "@/lib/hooks/use-admin";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    carrierId: string;
}

const copy = HISTORY_COPY;

export default function VettingHistory({ carrierId }: Props) {
    const query = useAuditLog({ scope: "carrier", scopeId: carrierId });
    const entries = query.data?.pages.flatMap((page) => page.items) ?? [];
    const years = query.data?.pages[0]?.retentionYears;

    return (
        <Panel label={copy.label} footer={years ? <p className="text-text-muted text-xs">{fillTemplate(copy.retention, { years: String(years) })}</p> : undefined}>
            {query.isPending ? <ProgressLine className="bg-border" /> : null}
            {query.isError ? <SectionFailure label={copy.label} failure={failureFrom(query.error)} onRetry={() => query.refetch()} /> : null}
            {query.isSuccess && entries.length === 0 ? <p className="text-text-secondary text-xs">{copy.empty}</p> : null}
            {entries.length ? (
                <section aria-label={copy.label} className="flex flex-col gap-3">
                    <ol className="flex flex-col">
                        {entries.map((entry) => (
                            <li key={entry.id} className="border-border flex flex-col gap-0.5 border-b py-2 text-xs first:pt-0 last:border-b-0">
                                <p className="text-text">{actionLabel(entry.action)}</p>
                                <p className="text-text-muted">{fillTemplate(copy.entry, { actor: entry.actor.name, date: vettingTime(entry.at) })}</p>
                                {entry.reason ? <p className="text-text-secondary">{reasonWord(entry.reason)}</p> : null}
                                {entry.changes.map((change) => (
                                    <p key={change.field} className="text-text-secondary">
                                        {changeText(change)}
                                    </p>
                                ))}
                            </li>
                        ))}
                    </ol>
                    {query.hasNextPage ? (
                        <Button tone="quiet" size="sm" className="self-start" pending={query.isFetchingNextPage} pendingLabel={copy.loadingOlder} onPress={() => query.fetchNextPage()}>
                            {copy.older}
                        </Button>
                    ) : null}
                </section>
            ) : null}
        </Panel>
    );
}
