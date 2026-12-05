"use client";
import { useEffect, useRef, type ReactNode } from "react";
import AttentionItem from "@/components/common/attention-item";
import SectionFailure from "@/components/common/section-failure";
import UpdatedAge from "@/components/common/updated-age";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import type { AttentionItemDto } from "@/lib/contract/schemas";
import { ATTENTION_COPY } from "@/lib/data/attention/copy";
import { useAttentionItems } from "@/lib/hooks/use-attention";
import type { AttentionScope } from "@/lib/types";
import { failureFrom } from "@/lib/utils/action-result";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    scope: AttentionScope;
    renderAction?: (item: AttentionItemDto) => ReactNode;
}

const copy = ATTENTION_COPY;

export default function AttentionQueue({ scope, renderAction }: Props) {
    const query = useAttentionItems(scope);
    const announce = useAnnounce();
    const told = useRef<number | null>(null);
    const page = query.data;
    const total = page?.total;

    useEffect(() => {
        if (total === undefined) return;
        if (told.current !== null && told.current !== total) announce({ message: pluralize(total, copy.count) });
        told.current = total;
    }, [announce, total]);

    const checked = page ? (
        <span className="text-text-muted text-xs">
            <UpdatedAge at={Date.parse(page.checkedAt)} template={query.isError ? copy.stale : copy.checked} />
        </span>
    ) : null;

    return (
        <Panel label={copy.title} aside={checked}>
            {!page && query.isError ? <SectionFailure label={copy.title} failure={failureFrom(query.error)} onRetry={() => void query.refetch()} /> : null}
            {!page && !query.isError ? <Skeleton lines={3} /> : null}
            {page ? (
                <>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-text text-sm">{page.total > 0 ? pluralize(page.total, copy.count) : copy.empty}</p>
                        {query.isError ? (
                            <Button tone="ghost" size="sm" pending={query.isFetching} onPress={() => void query.refetch()}>
                                {copy.retry}
                            </Button>
                        ) : null}
                    </div>
                    {page.items.length > 0 ? (
                        <ul className="divide-border border-border -mb-3 flex flex-col divide-y border-t">
                            {page.items.map((item) => (
                                <li key={item.id}>
                                    <AttentionItem item={item} action={renderAction?.(item)} />
                                </li>
                            ))}
                        </ul>
                    ) : null}
                </>
            ) : null}
        </Panel>
    );
}
