import { addMonths } from "date-fns";
import { hasAnyRole } from "@/lib/auth/roles";
import { invoiceIdOf } from "@/lib/billing/constants";
import { CLAIM_ACT_ROLES, CLAIM_EVIDENCE, CLAIM_FINANCE_ROLES, CLAIM_READ_ROLES, CLAIMS, isOpenClaim } from "@/lib/claims/constants";
import { claimEffects } from "@/lib/claims/effects";
import type { ClaimDto, ClaimEffectDto, ClaimLaneDto, ClaimPartyDto, ClaimRowDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { CURRENCY } from "@/lib/loads/constants";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { settlementIdOf } from "@/lib/mocks/settlement-views";
import type { MockClaim, MockLoad } from "@/lib/types";

const placeOf = (facility: string) => `${MOCK_FACILITIES[facility].city}, ${MOCK_FACILITIES[facility].region}`;

export const deliveredAt = (load: MockLoad) => {
    const last = load.stops[load.stops.length - 1];
    return last.departedAt ?? last.arrivedAt;
};

export const windowEnd = (delivered: string) => addMonths(new Date(delivered), CLAIMS.windowMonths).toISOString();

export const laneOf = (load: MockLoad): ClaimLaneDto => ({ origin: placeOf(load.stops[0].facility), destination: placeOf(load.stops[load.stops.length - 1].facility), deliveredAt: deliveredAt(load) });

export const partyOf = (organisation: string): ClaimPartyDto => {
    const { name, side } = MOCK_ORGANISATIONS[organisation];
    return { id: organisation, name, side };
};

export const roleOf = (caller: MockCaller, claim: MockClaim): ClaimDto["viewerRole"] | null => {
    if (caller.staff) return hasAnyRole(caller.user.roles, CLAIM_FINANCE_ROLES) ? "finance" : hasAnyRole(caller.user.roles, CLAIM_READ_ROLES) ? "observer" : null;
    if (!hasAnyRole(caller.user.roles, CLAIM_READ_ROLES)) return null;
    return caller.organisation === claim.claimant ? "claimant" : caller.organisation === claim.respondent ? "respondent" : null;
};

export const actsOn = (caller: MockCaller) => hasAnyRole(caller.user.roles, CLAIM_ACT_ROLES);

const effectsFor = (claim: MockClaim, role: ClaimDto["viewerRole"], amountCents: number): ClaimEffectDto[] => {
    const load = freightStore().loads.get(claim.loadId);
    const viewerSide = role === "claimant" ? partyOf(claim.claimant).side : role === "respondent" ? partyOf(claim.respondent).side : null;
    return claimEffects(partyOf(claim.claimant).side, amountCents)
        .filter(({ target }) => (target === "settlement" ? Boolean(load?.carrier) : true))
        .filter(({ target }) => viewerSide === null || (target === "invoice") === (viewerSide === "shipper"))
        .map((effect) => ({ ...effect, recordId: effect.target === "invoice" ? invoiceIdOf(claim.loadId) : settlementIdOf(claim.loadId) }));
};

const turnOf = (claim: MockClaim, role: ClaimDto["viewerRole"]) => (claim.turn ? { ...claim.turn, mine: claim.turn.party === role } : null);

export const toRow = (claim: MockClaim, role: ClaimDto["viewerRole"]): ClaimRowDto => ({
    id: claim.id,
    type: claim.type,
    status: claim.status,
    loadId: claim.loadId,
    claimant: partyOf(claim.claimant),
    respondent: partyOf(claim.respondent),
    amountCents: claim.amountCents,
    currency: CURRENCY,
    subject: claim.subject,
    turn: turnOf(claim, role),
    filedAt: claim.filedAt,
    updatedAt: claim.history[claim.history.length - 1]?.at ?? claim.filedAt,
});

export const toClaim = (claim: MockClaim, caller: MockCaller, role: ClaimDto["viewerRole"]): ClaimDto => {
    const load = freightStore().loads.get(claim.loadId);
    const documents = freightStore().documents;
    const evidence = claim.evidence.flatMap(({ documentId, addedBy, addedAt }) => {
        const document = documents.get(documentId);
        return document ? [{ documentId, type: document.type, fileName: document.fileName, addedBy, addedAt }] : [];
    });
    const required = CLAIM_EVIDENCE[claim.type];
    const open = isOpenClaim(claim.status);
    const acting = open && actsOn(caller) && role !== "observer";
    const proposing = claim.status === "AwaitingResponse" && claim.proposal !== null && claim.turn?.party === "claimant";
    const delivered = load ? deliveredAt(load) : null;
    return {
        ...toRow(claim, role),
        lane: load ? laneOf(load) : { origin: "", destination: "", deliveredAt: null },
        viewerRole: role,
        description: claim.description,
        evidence,
        requiredEvidence: [...required],
        missingEvidence: required.filter((type) => !evidence.some((item) => item.type === type)),
        responses: claim.responses,
        proposal: claim.proposal ? { ...claim.proposal, effects: effectsFor(claim, role, claim.proposal.amountCents) } : null,
        decision: claim.decision ? { ...claim.decision, effects: claim.decision.outcome === "resolved" ? effectsFor(claim, role, claim.decision.amountCents) : [] } : null,
        history: claim.history,
        can: {
            respond: acting && (role === "finance" || (claim.turn?.party === role && !(proposing && role === "claimant"))),
            addEvidence: acting,
            accept: acting && proposing && role === "claimant",
            contest: acting && proposing && role === "claimant",
            decide: acting && role === "finance",
        },
        filedBy: claim.filedBy,
        windowEndsAt: delivered ? windowEnd(delivered) : claim.filedAt,
        version: claim.version,
    };
};
