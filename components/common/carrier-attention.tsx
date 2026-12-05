"use client";
import AssignLoadButton from "@/components/common/assign-load-button";
import AttentionQueue from "@/components/common/attention-queue";
import TenderResponse from "@/components/common/tender-response";
import type { AttentionItemDto } from "@/lib/contract/schemas";

const actionFor = ({ action, actionable, subjectId }: AttentionItemDto) => {
    if (!actionable) return null;
    if (action === "assign") return <AssignLoadButton loadId={subjectId} />;
    return action === "respondTender" ? <TenderResponse loadId={subjectId} /> : null;
};

export default function CarrierAttention() {
    return <AttentionQueue scope="carrier" renderAction={actionFor} />;
}
