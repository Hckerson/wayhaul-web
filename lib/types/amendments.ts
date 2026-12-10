import type { AmendmentDecisionDto, AmendmentDto, AmendmentTermDto, MoneyChangeDto } from "@/lib/contract/schemas";
import type { Equipment } from "./quote";

export type AmendmentStatus = AmendmentDto["status"];

export type StoredAmendmentStatus = Exclude<AmendmentStatus, "lapsed">;

export type MockTermChange =
    | { kind: "window"; stop: number; shiftHours: number }
    | { kind: "addStop"; facility: string; type: "pickup" | "delivery"; at: number; opensInHours: number }
    | { kind: "weight"; deltaLb: number }
    | { kind: "equipment"; to: Equipment }
    | { kind: "text"; id: string; label: string; from: string | null; to: string | null };

export interface MockAmendmentTerms {
    changes: readonly MockTermChange[];
    shipperDeltaCents: number;
    carrierDeltaCents: number;
}

export interface MockAmendmentSeed extends MockAmendmentTerms {
    id: string;
    loadId: string;
    proposer: string;
    proposedHoursAgo: number;
    respondInHours: number;
    material: boolean;
    status: "open" | "accepted" | "pendingApproval";
    decidedHoursAgo?: number;
    decidedBy?: string;
    revision?: MockAmendmentTerms & { afterMinutes: number };
}

export interface AmendmentMoney {
    shipper: MoneyChangeDto;
    carrier: MoneyChangeDto;
}

export interface MockAmendment {
    id: string;
    loadId: string;
    proposer: string;
    proposedAt: number;
    respondBy: number;
    material: boolean;
    status: StoredAmendmentStatus;
    version: number;
    revisedAt: number | null;
    terms: MockAmendmentTerms;
    revision: (MockAmendmentTerms & { at: number }) | null;
    frozen: { terms: AmendmentTermDto[]; money: AmendmentMoney } | null;
    decision: AmendmentDecisionDto | null;
    approvalRequestId: string | null;
    keys: string[];
}
