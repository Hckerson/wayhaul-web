import type { AuditEntryDto, ComplianceItemDto, VettingDecisionInputDto } from "@/lib/contract/schemas";
import { MOCK_VETTING_TEXT } from "@/lib/data/mocks/vetting-evidence";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { DECIDED_STATUS } from "@/lib/compliance/constants";
import { recordAudit } from "@/lib/mocks/audit-store";
import { complianceOf } from "@/lib/mocks/carrier-compliance";
import type { CarrierRecord } from "@/lib/mocks/carrier-onboarding-store";
import { vettingStateOf } from "@/lib/mocks/carrier-vetting-store";
import { bookedLoadsOf } from "@/lib/mocks/carrier-vetting-view";
import { raiseDetected } from "@/lib/mocks/exception-store";
import { membersOf, notify } from "@/lib/mocks/notify";
import { fillTemplate } from "@/lib/utils/fill-template";

const STEP_OF: Record<ComplianceItemDto["key"], ComplianceItemDto["step"]> = {
    authority: "authority",
    company: "company",
    insuranceCertificate: "documents",
    w9: "documents",
    carrierAgreement: "documents",
    payout: "payout",
};

const nameOf = (organisation: string) => MOCK_ORGANISATIONS[organisation]?.name ?? organisation;

export const auditTarget = (record: CarrierRecord) => ({
    scope: "carrier" as const,
    scopeId: record.organisation,
    organisation: null,
    target: { type: "carrier", id: record.organisation, label: nameOf(record.organisation) },
});

const ACTIONS: Record<VettingDecisionInputDto["decision"], AuditEntryDto["action"]> = {
    approve: "vetting.decided",
    requestInfo: "vetting.more_info_requested",
    reject: "vetting.decided",
    suspend: "vetting.decided",
    reinstate: "vetting.decided",
    defer: "vetting.deferred",
};

const suspendLoads = (record: CarrierRecord, note: string, now: number) =>
    bookedLoadsOf(record.organisation).forEach((load) =>
        raiseDetected(
            {
                type: "complianceChange",
                loadId: load.id,
                severity: "high",
                rule: fillTemplate(MOCK_VETTING_TEXT.exceptionRule, { reason: note }),
                evidence: [fillTemplate(MOCK_VETTING_TEXT.exceptionEvidence, { carrier: nameOf(record.organisation) })],
                raisedAt: now,
                detentionCents: null,
            },
            now,
        ),
    );

const settle = (record: CarrierRecord, { decision, note, requested }: VettingDecisionInputDto, now: number) => {
    if (decision === "defer") return;
    record.status = DECIDED_STATUS[decision];
    const cleared = decision === "approve" || decision === "reinstate";
    record.reasons = cleared ? [] : [note];
    record.requested = decision === "requestInfo" ? requested.map((key) => ({ key, step: STEP_OF[key], reason: note })) : [];
    record.requestedAt = decision === "requestInfo" ? now : null;
    if (cleared) record.expectedAt = null;
    if (decision === "suspend") suspendLoads(record, note, now);
    notify(membersOf(record.organisation, ["carrier.admin"]), "complianceChanged", {});
};

export const applyDecision = (record: CarrierRecord, actor: AuditEntryDto["actor"], input: VettingDecisionInputDto) => {
    const now = new Date().getTime();
    const before = complianceOf(record).status;
    settle(record, input, now);
    record.version += 1;
    const after = complianceOf(record).status;
    vettingStateOf(record.organisation).lastDecision = { decision: input.decision, reasonCode: input.reasonCode, note: input.note, byName: actor.name, at: new Date(now).toISOString() };
    const conditional = input.conditionalReason ? [{ field: "Conditional rating accepted", before: null, after: input.conditionalReason }] : [];
    recordAudit(actor, { ...auditTarget(record), action: ACTIONS[input.decision], reason: `${input.reasonCode}: ${input.note}`, changes: [{ field: "Compliance status", before, after }, ...conditional] });
};
