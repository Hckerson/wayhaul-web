import { subDays } from "date-fns";
import { TIME_MS } from "@/lib/constants";
import type { MonitoringEventDto } from "@/lib/contract/schemas";
import { MOCK_MONITORING_ACKS, MOCK_MONITORING_SEEDS, MOCK_MONITORING_TEXT } from "@/lib/data/mocks/monitoring";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { COMPLIANCE_DASHBOARD } from "@/lib/compliance/constants";
import { typeName } from "@/lib/documents/view";
import { complianceSuspended } from "@/lib/mocks/compliance-affected";
import { companyDocumentsOf } from "@/lib/mocks/company-document-store";
import type { MockCompanyDocument } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

type RawEvent = Omit<MonitoringEventDto, "action" | "version" | "acknowledged">;
interface EventState {
    version: number;
    acknowledged: MonitoringEventDto["acknowledged"];
    rivalPlayed: boolean;
}

const holder = globalThis as typeof globalThis & { haulrMonitoring?: Map<string, EventState> };
const carrierOf = (organisation: string) => ({ id: organisation, name: MOCK_ORGANISATIONS[organisation]?.name ?? organisation });
const eventId = (organisation: string, type: MonitoringEventDto["type"], key: string) => `mon_${organisation}_${type}_${key}`;

const insuranceEvents = (organisation: string, documents: MockCompanyDocument[], now: number): RawEvent[] => {
    const accepted = documents.filter((document) => document.type === "insuranceCertificate" && document.review?.status === "accepted" && document.expiresAt);
    const latest = accepted.toSorted((first, second) => Date.parse(second.expiresAt ?? "") - Date.parse(first.expiresAt ?? ""))[0];
    if (!latest?.expiresAt) return [];
    const left = Date.parse(latest.expiresAt) - now;
    const base = { carrier: carrierOf(organisation), effectiveAt: latest.expiresAt, source: "documents" as const };
    if (left <= 0) return [{ ...base, id: eventId(organisation, "insuranceLapsed", latest.fileName), type: "insuranceLapsed", detail: MOCK_MONITORING_TEXT.lapsed }];
    const days = Math.ceil(left / TIME_MS.day);
    if (days > COMPLIANCE_DASHBOARD.expiringDays) return [];
    return [{ ...base, id: eventId(organisation, "insuranceExpiring", latest.fileName), type: "insuranceExpiring", detail: fillTemplate(MOCK_MONITORING_TEXT.expiring, { days: String(days) }) }];
};

const rejectionEvents = (organisation: string, documents: MockCompanyDocument[]): RawEvent[] =>
    documents
        .filter((document) => document.review?.status === "rejected")
        .map((document) => ({
            id: eventId(organisation, "documentRejected", document.fileName),
            carrier: carrierOf(organisation),
            type: "documentRejected",
            detail: fillTemplate(MOCK_MONITORING_TEXT.rejected, { document: typeName(document.type), note: document.review?.note ?? document.review?.reason ?? "" }),
            effectiveAt: document.createdAt,
            source: "documents",
        }));

const rawEvents = (now: number): RawEvent[] => [
    ...MOCK_MONITORING_SEEDS.map(({ organisation, type, detail, daysAgo, source }) => ({
        id: eventId(organisation, type, "seed"),
        carrier: carrierOf(organisation),
        type,
        detail,
        effectiveAt: subDays(now, daysAgo).toISOString(),
        source,
    })),
    ...Object.entries(MOCK_ORGANISATIONS)
        .filter(([, organisation]) => organisation.side === "carrier")
        .flatMap(([organisation]) => {
            const documents = companyDocumentsOf(organisation, now);
            return [...insuranceEvents(organisation, documents, now), ...rejectionEvents(organisation, documents)];
        }),
];

const stateOf = (event: RawEvent, now: number) => {
    const store = (holder.haulrMonitoring ??= new Map());
    const known = store.get(event.id);
    if (known) return known;
    const seed = MOCK_MONITORING_ACKS.find((ack) => ack.organisation === event.carrier.id && ack.type === event.type);
    const state: EventState = { version: 1, acknowledged: seed ? { byName: seed.byName, note: seed.note, at: new Date(now - seed.hoursAgo * TIME_MS.hour).toISOString() } : null, rivalPlayed: false };
    store.set(event.id, state);
    return state;
};

export const monitoringEvents = (now: number) =>
    rawEvents(now).map((event) => {
        const state = stateOf(event, now);
        const action: MonitoringEventDto["action"] = complianceSuspended(event.carrier.id) ? "suspended" : event.type === "insuranceExpiring" ? "reminderSent" : "none";
        return { event: { ...event, action, version: state.version, acknowledged: state.acknowledged }, state };
    });
