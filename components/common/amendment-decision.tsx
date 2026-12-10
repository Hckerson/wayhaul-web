"use client";
import Link from "next/link";
import AmendmentAccept from "@/components/common/amendment-accept";
import AmendmentDecline from "@/components/common/amendment-decline";
import AmendmentGoverning from "@/components/common/amendment-governing";
import AmendmentWithdraw from "@/components/common/amendment-withdraw";
import Panel from "@/components/ui/panel";
import { appRoutes } from "@/lib/app-routes";
import type { AmendmentDto, LoadDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import { useDecideAmendment } from "@/lib/hooks/use-loads";
import { outcomeLines } from "@/lib/loads/amendments";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    amendment: AmendmentDto;
    load: LoadDto;
}

const { decision: copy, withdraw: withdrawCopy } = AMENDMENT_COPY;

export default function AmendmentDecision({ amendment, load }: Props) {
    const { accept, decline, withdraw } = useDecideAmendment(amendment.loadId, amendment.id);
    const locked = accept.isPending || decline.isPending;
    const { status, canDecide, canWithdraw, approvalRequestId } = amendment;
    const lines = outcomeLines(amendment, load.stops[0].facility.timeZone);
    const carrier = load.carrier?.name ?? "";

    return (
        <Panel label={copy.label} footer={<AmendmentGoverning amendment={amendment} />}>
            {lines.map((line) => (
                <p key={line} className="text-text text-xs leading-relaxed">
                    {line}
                </p>
            ))}
            {status === "pendingApproval" ? (
                <p className="text-text-secondary text-xs">
                    {withdrawCopy.approval}{" "}
                    {approvalRequestId ? (
                        <Link href={`${appRoutes.approvals()}${queryString({ request: approvalRequestId })}`} className="text-text underline underline-offset-2">
                            {withdrawCopy.approvalLink}
                        </Link>
                    ) : null}
                </p>
            ) : null}
            {status === "open" && canWithdraw ? <p className="text-text-secondary text-xs">{fillTemplate(withdrawCopy.waiting, { carrier })}</p> : null}
            {status === "open" && !canDecide && !canWithdraw ? <p className="text-text-secondary text-xs">{copy.closedFor}</p> : null}
            {canDecide ? (
                <>
                    <AmendmentAccept amendment={amendment} carrier={carrier} accept={accept} locked={locked} />
                    <AmendmentDecline amendment={amendment} decline={decline} locked={locked} />
                </>
            ) : null}
            {canWithdraw ? <AmendmentWithdraw amendment={amendment} withdraw={withdraw} /> : null}
        </Panel>
    );
}
