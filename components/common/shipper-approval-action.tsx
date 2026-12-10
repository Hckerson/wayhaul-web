"use client";
import Link from "next/link";
import { nanoid } from "nanoid";
import { useState } from "react";
import ReasonDialog from "@/components/common/reason-dialog";
import Button from "@/components/ui/button";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { appRoutes } from "@/lib/app-routes";
import { outcomeMessage } from "@/lib/approvals/view";
import { QUIET_LINK } from "@/lib/auth/constants";
import type { AttentionItemDto } from "@/lib/contract/schemas";
import { APPROVALS_COPY } from "@/lib/data/approvals/copy";
import { SHIPPER_DASHBOARD_COPY } from "@/lib/data/dashboard/copy";
import { useApprovalRequest, useDecideApproval } from "@/lib/hooks/use-approvals";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    item: AttentionItemDto;
}

const { approval: copy } = SHIPPER_DASHBOARD_COPY;

export default function ShipperApprovalAction({ item }: Props) {
    const requestId = item.approvalId ?? null;
    const request = useApprovalRequest(requestId);
    const decide = useDecideApproval();
    const announce = useAnnounce();
    const [key, setKey] = useState(nanoid);
    const [sending, setSending] = useState(false);
    const failure = decide.isError ? failureFrom(decide.error) : null;
    const data = request.data;

    const run = (decision: "approve" | "reject", reason: string | undefined) => {
        if (!data) return;
        decide.mutate(
            { requestId: data.id, input: { decision, reason, version: data.version, idempotencyKey: key } },
            {
                onSuccess: (result) => {
                    setSending(false);
                    setKey(nanoid());
                    announce({ message: outcomeMessage(result) });
                },
                onError: (error) => {
                    const moved = failureFrom(error);
                    if (moved?.errorClass !== "validation") setSending(false);
                    if (moved && moved.errorClass !== "validation") announce({ message: moved.errorClass === "conflict" ? errorMessage(moved) : copy.decided, tone: "assertive" });
                },
            },
        );
    };

    if (!requestId) return null;

    return (
        <span className="flex flex-wrap items-center gap-2">
            <Button tone="ink" size="sm" className="min-h-11" isDisabled={!data?.canDecide} pending={decide.isPending && !sending} onPress={() => run("approve", undefined)}>
                {data ? fillTemplate(APPROVALS_COPY.decide.approve, { amount: formatMoney(data.amount.totalCents, data.amount.currency) }) : copy.approve}
            </Button>
            <Button tone="outline" size="sm" className="min-h-11" isDisabled={!data?.canDecide} onPress={() => setSending(true)}>
                {copy.sendBack}
            </Button>
            <Link href={`${appRoutes.approvals()}${queryString({ request: requestId })}`} className={`${QUIET_LINK} inline-flex min-h-11 items-center text-xs`}>
                {copy.review}
            </Link>
            <ReasonDialog
                isOpen={sending}
                kicker={item.subjectLabel}
                title={fillTemplate(copy.sendBackTitle, { load: item.subjectLabel })}
                consequence={copy.sendBackBody}
                confirmLabel={copy.sendBack}
                cancelLabel={copy.keep}
                needsReason
                pending={decide.isPending}
                failure={failure}
                destructive
                onClose={() => setSending(false)}
                onConfirm={(reason) => run("reject", reason)}
            />
        </span>
    );
}
