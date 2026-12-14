import { nanoid } from "nanoid";
import { TIME_MS } from "@/lib/constants";
import { MOCK_DOCUMENTS, MOCK_NOTIFICATIONS, MOCK_TRACKING_LINKS, mockDocumentId } from "@/lib/data/mocks/freight";
import { MOCK_FREIGHT, MOCK_LOADS } from "@/lib/data/mocks/loads";
import { timelineOf } from "@/lib/mocks/freight-timeline";
import type {
    MockCharge,
    MockDocument,
    MockLoad,
    MockLoadEvent,
    MockLoadSpec,
    MockNotification,
    MockTrackingLink,
} from "@/lib/types";

interface FreightStore {
    loads: Map<string, MockLoad>;
    events: MockLoadEvent[];
    links: Map<string, MockTrackingLink>;
    documents: Map<string, MockDocument>;
    notifications: Map<string, MockNotification>;
    blobs: Map<string, Uint8Array<ArrayBuffer>>;
    scans: Map<string, number>;
}

const holder = globalThis as typeof globalThis & { haulrFreightStore?: FreightStore };

const at = (now: number, hours: number) => new Date(now + hours * TIME_MS.hour).toISOString();

const chargesOf = ({ priceCents, payCents, pendingCents }: MockLoadSpec): MockCharge[] => [
    { party: "shipper", kind: "linehaul", amountCents: priceCents, status: "agreed" },
    { party: "shipper", kind: "fuel", amountCents: Math.round(priceCents * MOCK_FREIGHT.fuelShare), status: "agreed" },
    ...(pendingCents ? [{ party: "shipper", kind: "accessorial", amountCents: pendingCents, status: "pendingApproval" } satisfies MockCharge] : []),
    ...(payCents > 0
        ? [
              { party: "carrier", kind: "linehaul", amountCents: payCents, status: "agreed" } satisfies MockCharge,
              { party: "carrier", kind: "fuel", amountCents: Math.round(payCents * MOCK_FREIGHT.fuelShare), status: "agreed" } satisfies MockCharge,
          ]
        : []),
];

const loadFrom = (spec: MockLoadSpec, now: number): MockLoad => ({
    id: spec.id,
    status: spec.status,
    heldFrom: spec.heldFrom ?? null,
    version: 1,
    shipper: spec.shipper,
    carrier: spec.carrier ?? null,
    driver: spec.driver ?? null,
    truck: spec.truck ?? null,
    equipment: spec.equipment,
    commodity: spec.commodity,
    weightLb: spec.weightLb,
    pallets: spec.pallets ?? null,
    tempMinF: spec.tempF?.[0] ?? null,
    tempMaxF: spec.tempF?.[1] ?? null,
    hazmat: spec.hazmat ?? false,
    poNumber: spec.poNumber ?? null,
    bolNumber: spec.bolNumber ?? null,
    stops: spec.stops.map((stop, index) => ({
        id: `${spec.id}-${index + 1}`,
        sequence: index + 1,
        type: stop.type,
        facility: stop.facility,
        windowStart: at(now, stop.opensIn),
        windowEnd: at(now, stop.opensIn + MOCK_FREIGHT.windowHours),
        reference: stop.reference ?? null,
        instructions: stop.instructions ?? null,
        arrivedAt: stop.arrived === undefined ? null : at(now, -stop.arrived),
        departedAt: stop.departed === undefined ? null : at(now, -stop.departed),
    })),
    charges: chargesOf(spec),
    track: spec.track ?? null,
    seededAt: now,
    createdAt: at(now, -spec.ageHours),
    updatedAt: at(now, 0),
});

const statusChanges = (events: readonly MockLoadEvent[], loadId: string) =>
    events.filter((event) => event.loadId === loadId && event.type === "statusChanged").length;

const addLoads = (store: Pick<FreightStore, "loads" | "events">, specs: readonly MockLoadSpec[], now: number) => {
    specs.forEach((spec) => {
        const load = loadFrom(spec, now);
        const events = timelineOf(load, now);
        store.events.push(...events);
        store.loads.set(load.id, { ...load, version: 1 + statusChanges(events, load.id) });
    });
};

const documentOf = (document: (typeof MOCK_DOCUMENTS)[number], index: number, now: number): [string, MockDocument] => {
    const id = mockDocumentId(index);
    const contentType = document.fileName.endsWith(".pdf") ? "application/pdf" : document.fileName.endsWith(".png") ? "image/png" : "image/jpeg";
    return [id, { id, loadId: document.load, type: document.type, fileName: document.fileName, contentType, sizeBytes: document.sizeBytes, scanStatus: document.scanStatus, version: 1, uploadedByName: document.by, createdAt: at(now, -document.ageHours) }];
};

const seedFreight = (): FreightStore => {
    const now = new Date().getTime();
    const spine: Pick<FreightStore, "loads" | "events"> = { loads: new Map(), events: [] };
    addLoads(spine, MOCK_LOADS, now);

    return {
        ...spine,
        links: new Map(
            MOCK_TRACKING_LINKS.map((link) => [
                link.token,
                { id: nanoid(), token: link.token, loadId: link.load, createdByName: link.by, createdAt: at(now, -link.ageHours), revokedAt: link.revokedHoursAgo ? at(now, -link.revokedHoursAgo) : null },
            ]),
        ),
        documents: new Map(MOCK_DOCUMENTS.map((document, index) => documentOf(document, index, now))),
        notifications: new Map(
            MOCK_NOTIFICATIONS.map((notification) => {
                const id = nanoid();
                const createdAt = at(now, -notification.ageHours);
                return [id, { id, userId: notification.user, event: notification.event, loadId: notification.load, createdAt, readAt: notification.read ? createdAt : null }];
            }),
        ),
        blobs: new Map(),
        scans: new Map(),
    };
};

export const freightStore = (): FreightStore => {
    const store = (holder.haulrFreightStore ??= seedFreight());
    const added = MOCK_LOADS.filter((spec) => !store.loads.has(spec.id));
    if (added.length > 0) addLoads(store, added, new Date().getTime());
    if (!store.documents.has(mockDocumentId(MOCK_DOCUMENTS.length - 1))) {
        const now = new Date().getTime();
        MOCK_DOCUMENTS.forEach((document, index) => {
            if (!store.documents.has(mockDocumentId(index))) store.documents.set(...documentOf(document, index, now));
        });
    }
    return store;
};
