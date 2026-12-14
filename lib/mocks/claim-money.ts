import { INVOICED_STATUSES } from "@/lib/billing/constants";
import { CLAIMS, isOpenClaim } from "@/lib/claims/constants";
import type { ClaimSubjectDto } from "@/lib/contract/schemas";
import { INVOICE_COPY } from "@/lib/data/billing/invoice-copy";
import { claimsOn } from "@/lib/mocks/claim-store";
import { partyOf } from "@/lib/mocks/claim-views";
import { recordEvent, type MockCaller } from "@/lib/mocks/freight-access";
import { invoiceOf } from "@/lib/mocks/invoice-store";
import { moneyOf } from "@/lib/mocks/load-views";
import { settlementOf } from "@/lib/mocks/settlement-views";
import type { AccountSide, LoadStatus, MockClaim, MockLoad } from "@/lib/types";

const HOLDABLE: readonly LoadStatus[] = ["PodVerified", "Invoiced", "Paid", "Closed"];
const SETTLED: readonly LoadStatus[] = ["PodVerified", ...INVOICED_STATUSES];

export const subjectsFor = (load: MockLoad, side: AccountSide, now: number): ClaimSubjectDto[] => {
    if (side === "shipper") {
        if (!INVOICED_STATUSES.includes(load.status)) return [];
        const invoice = invoiceOf(load);
        return invoice.lines
            .filter((line) => line.amountCents > 0)
            .map((line) => ({ kind: "invoiceLine", recordId: invoice.id, itemId: line.id, label: INVOICE_COPY.lines.kinds[line.kind], amountCents: line.amountCents }));
    }
    if (!SETTLED.includes(load.status) || !load.carrier) return [];
    const { row, deductions } = settlementOf(load, now);
    return deductions.flatMap((deduction) =>
        deduction.amountCents !== null && deduction.amountCents > 0 && !deduction.id.includes(CLAIMS.referencePrefix)
            ? [{ kind: "deduction" as const, recordId: row.id, itemId: deduction.id, label: deduction.label, amountCents: deduction.amountCents }]
            : [],
    );
};

export const valueOf = (load: MockLoad, side: AccountSide) => moneyOf(load.charges, side === "shipper" ? "shipper" : "carrier").totalCents;

const changeStatus = (load: MockLoad, caller: MockCaller, to: LoadStatus) => {
    const from = load.status;
    Object.assign(load, { status: to, version: load.version + 1, updatedAt: new Date().toISOString(), updatedBy: caller.user.name });
    recordEvent(load.id, caller, { type: "statusChanged", category: "status", fromStatus: from, toStatus: to, reason: null, city: null });
};

export const holdLoad = (load: MockLoad, claim: MockClaim, caller: MockCaller) => {
    if (!claim.subject) return;
    if (load.status === "Disputed") {
        claim.restoreStatus = claimsOn(load.id).find((other) => other.id !== claim.id && other.restoreStatus)?.restoreStatus ?? null;
        return;
    }
    if (!HOLDABLE.includes(load.status)) return;
    claim.restoreStatus = load.status;
    changeStatus(load, caller, "Disputed");
};

export const releaseLoad = (load: MockLoad, claim: MockClaim, caller: MockCaller) => {
    const holding = claimsOn(load.id).some((other) => other.id !== claim.id && other.subject && isOpenClaim(other.status));
    if (load.status === "Disputed" && claim.restoreStatus && !holding) changeStatus(load, caller, claim.restoreStatus);
};

export const claimantSide = (caller: MockCaller): AccountSide | null => (caller.organisation ? partyOf(caller.organisation).side : null);
