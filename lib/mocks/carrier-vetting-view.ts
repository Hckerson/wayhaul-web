import { subDays } from "date-fns";
import { TIME_MS } from "@/lib/constants";
import type { CarrierVettingDto, VettingInsuranceDto, VettingSafetyDto } from "@/lib/contract/schemas";
import { MOCK_REGISTRY } from "@/lib/data/mocks/carrier-registry";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { BOOKED_STATUSES, DECISIONS_BY_STATUS } from "@/lib/compliance/constants";
import { COMPANY_DOCUMENTS, COMPANY_TYPES } from "@/lib/documents/constants";
import { complianceOf } from "@/lib/mocks/carrier-compliance";
import { registryRecordOf } from "@/lib/mocks/carrier-onboarding";
import type { CarrierRecord } from "@/lib/mocks/carrier-onboarding-store";
import { vettingSeedOf, vettingStateOf } from "@/lib/mocks/carrier-vetting-store";
import { latestOf, requirementOf, settleCompany } from "@/lib/mocks/company-document-store";
import type { MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import type { MockVettingSafety } from "@/lib/types";

const daysAgo = (days: number | null, now: number) => (days === null ? null : subDays(now, days).toISOString());

const safetyOf = ({ ratedDaysAgo, outOfServiceDaysAgo, ...safety }: MockVettingSafety, now: number): VettingSafetyDto => ({
    ...safety,
    ratedAt: daysAgo(ratedDaysAgo, now),
    outOfServiceSince: daysAgo(outOfServiceDaysAgo, now),
});

const insuranceOf = (organisation: string, now: number): VettingInsuranceDto[] => {
    const latest = latestOf(organisation, "insuranceCertificate");
    const certificate = latest ? settleCompany(latest, now) : null;
    const expired = certificate?.expiresAt ? Date.parse(certificate.expiresAt) < now : false;
    const line = (kind: VettingInsuranceDto["kind"], coverageCents: number | null, minimumCents: number): VettingInsuranceDto => ({
        kind,
        coverageCents,
        minimumCents,
        meets: coverageCents !== null && coverageCents >= minimumCents && !expired,
        expiresAt: certificate?.expiresAt ?? null,
        verifiedAt: certificate?.review?.status === "accepted" ? certificate.createdAt : null,
    });
    return [line("liability", certificate?.liabilityCents ?? null, COMPANY_DOCUMENTS.minimums.liabilityCents), line("cargo", certificate?.cargoCents ?? null, COMPANY_DOCUMENTS.minimums.cargoCents)];
};

export const bookedLoadsOf = (organisation: string) => [...freightStore().loads.values()].filter((load) => load.carrier === organisation && BOOKED_STATUSES.includes(load.status));

export const approvalBlockOf = (safety: VettingSafetyDto): CarrierVettingDto["approvalBlock"] => {
    if (safety.outOfService) return "outOfService";
    return safety.rating === "Unsatisfactory" ? "unsatisfactoryRating" : null;
};

export const vettingView = (record: CarrierRecord, caller: MockCaller): CarrierVettingDto => {
    const now = new Date().getTime();
    const { organisation } = record;
    const seed = vettingSeedOf(organisation);
    const state = vettingStateOf(organisation);
    const compliance = complianceOf(record);
    const registry = record.authority ? MOCK_REGISTRY[record.authority.usdot] : undefined;
    const safety = safetyOf(seed.safety, now);
    const waiting = compliance.status === "PendingReview" || compliance.status === "InfoRequested";
    const dueAt = waiting ? record.expectedAt : null;
    return {
        carrier: { id: organisation, name: MOCK_ORGANISATIONS[organisation]?.name ?? organisation },
        status: compliance.status,
        version: record.version,
        submittedAt: compliance.submittedAt,
        dueAt: dueAt === null ? null : new Date(dueAt).toISOString(),
        overdue: dueAt !== null && dueAt < now,
        authority: {
            source: seed.sourceDown ? "unavailable" : "ok",
            fetchedAt: new Date(state.fetchedAt).toISOString(),
            stale: Boolean(seed.sourceDown) || now - state.fetchedAt > TIME_MS.day,
            record: registry ? registryRecordOf(registry) : null,
            submitted: record.authority,
            mismatches: [...(seed.mismatches ?? [])],
            safety,
            history: seed.history.map(({ event, daysAgo: days }) => ({ event, at: subDays(now, days).toISOString() })),
        },
        insurance: insuranceOf(organisation, now),
        documents: COMPANY_TYPES.carrier.map((type) => ({ ...requirementOf(caller, organisation, type, now), canUpload: false })),
        outstanding: compliance.outstanding,
        signals: seed.signals.map(({ id, kind, severity, title, explanation, restricted }) => ({
            id,
            kind,
            severity,
            title,
            explanation,
            restricted,
            version: state.signals.get(id)?.version ?? 1,
            reviewed: state.signals.get(id)?.reviewed ?? null,
        })),
        signalsComputedAt: new Date(state.computedAt).toISOString(),
        bookedLoads: bookedLoadsOf(organisation).length,
        approvalBlock: approvalBlockOf(safety),
        decisions: [...DECISIONS_BY_STATUS[compliance.status]],
        lastDecision: state.lastDecision,
    };
};
