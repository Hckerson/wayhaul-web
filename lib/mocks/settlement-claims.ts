import { effectOn } from "@/lib/claims/effects";
import type { ChargeDto, SettlementDeductionDto } from "@/lib/contract/schemas";
import { MOCK_DEDUCTIONS, MOCK_SETTLEMENTS } from "@/lib/data/mocks/settlements";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { claimsOn, openClaimOn } from "@/lib/mocks/claim-store";
import { CURRENCY } from "@/lib/loads/constants";
import { fillTemplate } from "@/lib/utils/fill-template";
import { formatMoney } from "@/lib/utils/currency";

const copy = MOCK_SETTLEMENTS.claims;

export const settlementAdjustments = (loadId: string, settlementId: string) => {
    const resolved = claimsOn(loadId).flatMap((claim) => {
        const effect = claim.decision?.outcome === "resolved" ? effectOn(MOCK_ORGANISATIONS[claim.claimant].side, claim.decision.amountCents, "settlement") : null;
        return effect ? [{ claim, effect }] : [];
    });
    const credited = (itemId: string) =>
        resolved.filter(({ claim, effect }) => effect.direction === "credit" && claim.subject?.itemId === itemId).reduce((total, { effect }) => total + effect.amountCents, 0);

    const seeded = (MOCK_DEDUCTIONS[loadId] ?? []).map((seed, index): SettlementDeductionDto => {
        const id = `${settlementId}-${index + 1}`;
        const back = Math.min(credited(id), seed.amountCents);
        return { id, label: seed.label, reason: back > 0 ? fillTemplate(copy.reduced, { reason: seed.reason, amount: formatMoney(back, CURRENCY) }) : seed.reason, amountCents: seed.amountCents - back, disputed: openClaimOn(id) !== null };
    });
    const charged = resolved.flatMap(({ claim, effect }): SettlementDeductionDto[] =>
        effect.direction === "debit" ? [{ id: `${settlementId}-${claim.id}`, label: fillTemplate(copy.label, { id: claim.id }), reason: fillTemplate(copy.reason, { type: claim.type }), amountCents: effect.amountCents, disputed: false }] : [],
    );
    const extras = resolved.flatMap(({ claim, effect }): ChargeDto[] => (effect.direction === "credit" && claim.subject?.kind !== "deduction" ? [{ kind: "accessorial", amountCents: effect.amountCents, status: "agreed" }] : []));
    return { deductions: [...seeded, ...charged], extras };
};
