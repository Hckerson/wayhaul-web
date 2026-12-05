import { TIME_MS } from "@/lib/constants";
import type { TenderProgressDto, TenderStepDto } from "@/lib/contract/schemas";
import { MOCK_STANDING } from "@/lib/data/mocks/standing";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { MOCK_PREFERRED, MOCK_TENDER_RULES, MOCK_TENDERS } from "@/lib/data/mocks/tenders";
import type { MockLoad, MockPreferred, MockTender, MockTenderRule } from "@/lib/types";

interface TenderStore {
    preferred: Map<string, Map<string, MockPreferred>>;
    rules: Map<string, MockTenderRule>;
    tenders: Map<string, MockTender>;
}

const holder = globalThis as typeof globalThis & { haulrTenders?: TenderStore };

const seed = (now: number): TenderStore => {
    const rules = new Map(MOCK_TENDER_RULES.map((rule) => [rule.id, { ...rule, carriers: [...rule.carriers], version: 1, updatedAt: now, updatedBy: null }]));
    const seeded = rules.get(MOCK_TENDERS.seeded.rule);
    const tenders = new Map<string, MockTender>();
    if (seeded) {
        const { loadId, startedMinutesAgo } = MOCK_TENDERS.seeded;
        const startedAt = now - startedMinutesAgo * TIME_MS.minute;
        tenders.set(loadId, { loadId, strategy: "both", carriers: [...seeded.carriers], windowMinutes: seeded.windowMinutes, startedAt, declined: new Map(), skippedAt: null, skippedBy: null });
    }
    const preferred = new Map(
        Object.entries(MOCK_PREFERRED).map(([organisation, list]) => [
            organisation,
            new Map((list ?? []).map((entry) => [entry.carrier, { addedAt: now - entry.addedDaysAgo * TIME_MS.day, addedBy: entry.addedBy }])),
        ]),
    );
    return { preferred, rules, tenders };
};

export const tenderStore = () => (holder.haulrTenders ??= seed(new Date().getTime()));

export const ineligibility = (carrier: string) =>
    (MOCK_STANDING[carrier] ?? []).some((entry) => entry.severity === "blocking" && entry.capabilities.includes("book")) ? MOCK_TENDERS.ineligible : null;

export const partyOf = (carrier: string) => ({ id: carrier, name: MOCK_ORGANISATIONS[carrier]?.name ?? carrier });

const iso = (instant: number) => new Date(instant).toISOString();

export const progressOf = (tender: MockTender, load: MockLoad, now: number): TenderProgressDto => {
    const window = tender.windowMinutes * TIME_MS.minute;
    const stop = tender.skippedAt ?? Number.POSITIVE_INFINITY;
    const steps: TenderStepDto[] = [];
    let at = tender.startedAt;
    let state: TenderProgressDto["state"] | null = null;
    for (const [index, carrier] of tender.carriers.entries()) {
        const base = { carrier: partyOf(carrier), position: index + 1, offeredAt: null, endsAt: null };
        const reason = ineligibility(carrier);
        if (reason) {
            steps.push({ ...base, outcome: "skipped", reason });
            continue;
        }
        if (state !== null || at >= stop || at > now) {
            steps.push({ ...base, outcome: "waiting", reason: null });
            continue;
        }
        const offeredAt = iso(at);
        const expires = at + window;
        if (load.status !== "Posted" && load.carrier === carrier) {
            state = "accepted";
            steps.push({ ...base, outcome: "accepted", reason: null, offeredAt, endsAt: load.updatedAt });
            continue;
        }
        const declined = tender.declined.get(carrier);
        const ended = Math.min(declined ?? Number.POSITIVE_INFINITY, expires, stop);
        if (ended > now) {
            state = "offering";
            steps.push({ ...base, outcome: "offered", reason: null, offeredAt, endsAt: iso(expires) });
            continue;
        }
        const outcome = ended === stop ? "skipped" : declined !== undefined && declined <= expires ? "declined" : "timedOut";
        steps.push({ ...base, outcome, reason: null, offeredAt, endsAt: iso(ended) });
        at = ended;
    }
    const finalState = state ?? (tender.skippedAt !== null || tender.strategy === "both" ? "openMarket" : "unfilled");
    const current = steps.find((step) => step.outcome === "offered");
    const waiting = steps.filter((step) => step.outcome === "waiting").length;
    const opensAt = current?.endsAt ? Math.min(stop, Date.parse(current.endsAt) + waiting * window) : Math.min(at, stop);
    const neverOpens = finalState === "accepted" || (tender.strategy === "waterfall" && tender.skippedAt === null);
    return { loadId: tender.loadId, strategy: tender.strategy, state: finalState, windowMinutes: tender.windowMinutes, steps, openMarketAt: neverOpens ? null : iso(opensAt), skippedBy: tender.skippedBy };
};

export const holderOf = (load: MockLoad, now: number) => {
    const tender = tenderStore().tenders.get(load.id);
    if (!tender || load.status !== "Posted") return null;
    const progress = progressOf(tender, load, now);
    return { progress, holder: progress.steps.find((step) => step.outcome === "offered")?.carrier.id ?? null };
};

export const heldFromCarrier = (load: MockLoad, carrier: string | null, now = new Date().getTime()) => {
    const found = holderOf(load, now);
    if (!found) return false;
    if (found.progress.state === "openMarket") return false;
    return found.holder === null || found.holder !== carrier;
};
