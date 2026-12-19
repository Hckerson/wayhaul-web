"use client";
import { nanoid } from "nanoid";
import { useRef, useState, type KeyboardEvent } from "react";
import LiveSection from "@/components/common/live-section";
import PodRejectDialog from "@/components/common/pod-reject-dialog";
import PodReviewCard from "@/components/common/pod-review-card";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import Switch from "@/components/ui/switch";
import type { DecidePodDto, PodReviewItemDto } from "@/lib/contract/schemas";
import { FINANCE_COPY } from "@/lib/data/finance/copy";
import { FINANCE, POD_SHORTCUTS } from "@/lib/finance/constants";
import { usePodQueue, useVerifyPod } from "@/lib/hooks/use-finance";
import { useStoredToggle } from "@/lib/hooks/use-stored-toggle";
import type { PodRejectReason } from "@/lib/types";
import { TEXT_ENTRY } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";
import { refusalText } from "@/lib/utils/refusal-text";

const copy = FINANCE_COPY.pods;

export default function PodReviewQueue() {
    const queue = usePodQueue();
    const decide = useVerifyPod();
    const announce = useAnnounce();
    const { enabled, setEnabled } = useStoredToggle(FINANCE.shortcutStorage, true);
    const [position, setPosition] = useState(0);
    const [rejecting, setRejecting] = useState<PodReviewItemDto | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const focusRef = useRef<HTMLDivElement>(null);
    const items = queue.data?.pages.flatMap((page) => page.items) ?? [];
    const total = queue.data?.pages[0]?.total ?? 0;
    const index = Math.min(position, Math.max(0, items.length - 1));
    const current = items[index];

    const move = (step: number) => {
        const next = Math.max(0, Math.min(items.length - 1, index + step));
        if (next === items.length - 1 && queue.hasNextPage && !queue.isFetchingNextPage) void queue.fetchNextPage();
        setPosition(next);
        setProblem(null);
        focusRef.current?.focus();
    };

    const send = (item: PodReviewItemDto, input: Omit<DecidePodDto, "version" | "idempotencyKey">, done: string) => {
        setProblem(null);
        decide.mutate(
            { reviewId: item.id, input: { ...input, version: item.version, idempotencyKey: nanoid() } },
            {
                onSuccess: () => {
                    setRejecting(null);
                    announce({ message: fillTemplate(done, { load: item.loadId }) });
                    focusRef.current?.focus();
                },
                onError: (error) => setProblem(refusalText(error)),
            },
        );
    };

    const verify = () => {
        if (current && !decide.isPending) send(current, { decision: "verify" }, copy.verified);
    };
    const reject = (reason: PodRejectReason, note: string) => {
        if (rejecting) send(rejecting, { decision: "reject", reason, ...(note ? { note } : {}) }, copy.rejected);
    };
    const openReject = () => {
        if (!current) return;
        setProblem(null);
        setRejecting(current);
    };

    const keys: Record<string, () => void> = {
        [POD_SHORTCUTS.verify]: verify,
        [POD_SHORTCUTS.reject]: openReject,
        [POD_SHORTCUTS.next]: () => move(1),
        [POD_SHORTCUTS.previous]: () => move(-1),
    };

    const shortcut = (event: KeyboardEvent<HTMLElement>) => {
        const run = enabled && !rejecting ? keys[event.key.toLowerCase()] : undefined;
        if (!run || event.metaKey || event.ctrlKey || event.altKey || (event.target instanceof Element && event.target.closest(TEXT_ENTRY))) return;
        event.preventDefault();
        run();
    };

    return (
        <Panel
            label={copy.label}
            aside={queue.data ? <span className="text-text-muted text-xs tabular-nums">{pluralize(total, copy.count)}</span> : null}
            footer={<Switch label={copy.shortcutsOn} size="sm" isSelected={enabled} onChange={setEnabled} />}
        >
            <LiveSection label={copy.label} query={queue}>
                {() =>
                    current ? (
                        <div ref={focusRef} tabIndex={-1} onKeyDown={shortcut} className="flex flex-col gap-3 outline-none">
                            <PodReviewCard key={current.id} item={current} />
                            <div className="flex flex-wrap items-center gap-2">
                                <Button tone="ink" size="sm" pending={decide.isPending && !rejecting} pendingLabel={copy.verifying} onPress={verify}>
                                    {copy.verify}
                                </Button>
                                <Button tone="outline" size="sm" isDisabled={decide.isPending} onPress={openReject}>
                                    {copy.reject}
                                </Button>
                                <span className="text-text-muted ml-auto text-xs tabular-nums">{fillTemplate(copy.position, { index: String(index + 1), total: String(total) })}</span>
                                <Button tone="ghost" size="sm" isDisabled={index === 0} onPress={() => move(-1)}>
                                    {copy.previous}
                                </Button>
                                <Button tone="ghost" size="sm" isDisabled={index >= items.length - 1 && !queue.hasNextPage} onPress={() => move(1)}>
                                    {copy.next}
                                </Button>
                            </div>
                            {problem && !rejecting ? (
                                <p role="alert" className="text-error text-xs">
                                    {problem}
                                </p>
                            ) : null}
                            {enabled ? <p className="text-text-muted text-xs">{copy.shortcuts}</p> : null}
                        </div>
                    ) : (
                        <p className="text-text-secondary">{copy.empty}</p>
                    )
                }
            </LiveSection>
            <PodRejectDialog key={rejecting?.id ?? "closed"} loadId={rejecting?.loadId ?? null} pending={decide.isPending} error={rejecting ? problem : null} onClose={() => setRejecting(null)} onReject={reject} />
        </Panel>
    );
}
