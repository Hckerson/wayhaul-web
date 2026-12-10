"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import ApprovalDelegation from "@/components/common/approval-delegation";
import ApprovalDetail from "@/components/common/approval-detail";
import ApprovalQueue from "@/components/common/approval-queue";
import Drawer from "@/components/ui/drawer";
import SegmentedControl from "@/components/ui/segmented-control";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { appRoutes } from "@/lib/app-routes";
import { APPROVALS } from "@/lib/approvals/constants";
import { outcomeMessage } from "@/lib/approvals/view";
import type { ApprovalDecisionResultDto } from "@/lib/contract/schemas";
import { APPROVALS_COPY as copy } from "@/lib/data/approvals/copy";
import { useApprovalRequest, useApprovalRequests } from "@/lib/hooks/use-approvals";
import { useWide } from "@/lib/hooks/use-wide";
import type { ActionFailure, ApprovalView } from "@/lib/types";
import { errorMessage } from "@/lib/utils/action-result";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    decider: boolean;
    initialView: ApprovalView;
    initialRequest: string | null;
}

export default function ApprovalsBoard({ decider, initialView, initialRequest }: Props) {
    const router = useRouter();
    const wide = useWide();
    const announce = useAnnounce();
    const [view, setView] = useState(initialView);
    const [selected, setSelected] = useState(initialRequest);
    const [limit, setLimit] = useState<number>(APPROVALS.pageSize);
    const requests = useApprovalRequests({ view, limit });
    const picked = useApprovalRequest(selected);
    const chosen = requests.data?.items.find(({ id }) => id === selected) ?? picked.data ?? null;
    const views = decider ? copy.views : copy.views.filter(({ value }) => value !== "decide");

    const go = (nextView: ApprovalView, request: string | null) => {
        setView(nextView);
        setSelected(request);
        router.replace(`${appRoutes.approvals()}${queryString({ view: nextView, request: request ?? undefined })}`, { scroll: false });
    };

    const onDecided = (result: ApprovalDecisionResultDto) => announce({ message: outcomeMessage(result) });
    const onMoved = (failure: ActionFailure) => {
        announce({ message: errorMessage(failure), tone: "assertive" });
        void requests.refetch();
    };

    const detail = chosen ? <ApprovalDetail key={chosen.id} initial={chosen} onDecided={onDecided} onMoved={onMoved} /> : null;

    return (
        <div className="flex flex-col gap-4">
            <SegmentedControl label={copy.viewLabel} options={views} value={view} onChange={(next) => go(next, null)} size="sm" className="self-start" />
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:items-start">
                <div className="flex flex-col gap-4">
                    <ApprovalQueue query={requests} view={view} selected={selected} onSelect={(id) => go(view, id)} onMore={() => setLimit(limit + APPROVALS.pageSize)} />
                    {decider ? <ApprovalDelegation /> : null}
                </div>
                {wide ? (detail ?? <p className="text-text-muted border-border border border-dashed p-4 text-xs">{copy.detail.empty}</p>) : null}
            </div>
            {wide ? null : (
                <Drawer isOpen={chosen !== null} onOpenChange={(open) => {
                        if (!open) go(view, null);
                    }} side="bottom" title={chosen ? copy.typeLong[chosen.type] : copy.title}>
                    {detail}
                </Drawer>
            )}
        </div>
    );
}
