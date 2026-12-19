import { MOCK_VETTING_TEXT } from "@/lib/data/mocks/vetting-evidence";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { BOOKED_STATUSES } from "@/lib/compliance/constants";
import { carrierRecordOf, carrierStanding } from "@/lib/mocks/carrier-onboarding-store";
import { freightStore } from "@/lib/mocks/freight-store";
import type { MockDetection, MockLoad } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

export const complianceBlocked = (organisation: string) => carrierStanding(organisation) !== null;
export const complianceSuspended = (organisation: string) => carrierRecordOf(organisation)?.status === "Suspended";

export const affectedByCompliance = (load: MockLoad) => load.carrier !== null && BOOKED_STATUSES.includes(load.status) && complianceBlocked(load.carrier);

export const complianceDetections = (now: number): MockDetection[] =>
    [...freightStore().loads.values()].filter(affectedByCompliance).flatMap((load) => {
        const carrier = load.carrier;
        if (!carrier) return [];
        const reason = carrierRecordOf(carrier)?.reasons[0] ?? MOCK_VETTING_TEXT.blockedReason;
        return [
            {
                type: "complianceChange",
                loadId: load.id,
                severity: "high",
                rule: fillTemplate(MOCK_VETTING_TEXT.exceptionRule, { reason }),
                evidence: [fillTemplate(MOCK_VETTING_TEXT.exceptionEvidence, { carrier: MOCK_ORGANISATIONS[carrier]?.name ?? carrier })],
                raisedAt: now,
                detentionCents: null,
            },
        ];
    });
