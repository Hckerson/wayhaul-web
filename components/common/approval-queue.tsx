"use client";
import type { UseQueryResult } from "@tanstack/react-query";
import ApprovalItem from "@/components/common/approval-item";
import SectionState from "@/components/common/section-state";
import UpdatedAge from "@/components/common/updated-age";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import { APPROVALS } from "@/lib/approvals/constants";
import type { ApprovalListDto } from "@/lib/contract/schemas";
import { APPROVALS_COPY as copy } from "@/lib/data/approvals/copy";
import { useNow } from "@/lib/hooks/use-now";
import type { ApprovalView } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    query: UseQueryResult<ApprovalListDto>;
    view: ApprovalView;
    selected: string | null;
    onSelect: (requestId: string) => void;
    onMore: () => void;
}

export default function ApprovalQueue({ query, view, selected, onSelect, onMore }: Props) {
    const now = useNow();
    const stale = now !== null && query.dataUpdatedAt > 0 && now - query.dataUpdatedAt > APPROVALS.refreshMs * 2;

    return (
        <Panel
            label={copy.queue.label}
            aside={
                query.data ? (
                    <span className={stale ? "text-signal-warning text-xs" : "text-text-muted text-xs"}>
                        <UpdatedAge at={query.dataUpdatedAt} template={stale ? copy.queue.stale : copy.queue.checked} />
                    </span>
                ) : null
            }
        >
            <SectionState
                label={copy.queue.label}
                query={query}
                isEmpty={(list) => list.items.length === 0}
                empty={
                    <div className="flex flex-col gap-1 text-xs">
                        <p className="text-text text-sm">{copy.empty[view]}</p>
                        {view === "decide" && query.data && query.data.approvers.length > 0 ? <p className="text-text-secondary">{fillTemplate(copy.empty.others, { names: query.data.approvers.join(", ") })}</p> : null}
                    </div>
                }
            >
                {(list) => (
                    <div className="flex flex-col gap-3">
                        <p className="text-text-muted text-xs" aria-live="polite">
                            {pluralize(list.total, copy.queue.count)}
                        </p>
                        <ul className="flex flex-col gap-1">
                            {list.items.map((request) => (
                                <ApprovalItem key={request.id} request={request} selected={request.id === selected} onSelect={() => onSelect(request.id)} />
                            ))}
                        </ul>
                        {list.nextCursor ? (
                            <Button tone="ghost" size="sm" className="self-start" pending={query.isFetching} onPress={onMore}>
                                {copy.queue.more}
                            </Button>
                        ) : null}
                    </div>
                )}
            </SectionState>
        </Panel>
    );
}
