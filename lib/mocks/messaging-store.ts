import { TIME_MS } from "@/lib/constants";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import type { ThreadDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_MESSAGING, MOCK_THREADS } from "@/lib/data/mocks/messaging";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { sees, type MockCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { mockStore } from "@/lib/mocks/store";
import type { LoadStatus, MockAttachment, MockMessage, MockThread, MockUser, ThreadKind } from "@/lib/types";

interface MessagingStore {
    threads: Map<string, MockThread>;
    messages: Map<string, MockMessage>;
    reads: Map<string, number>;
    attachments: Map<string, MockAttachment>;
    blobs: Map<string, Uint8Array<ArrayBuffer>>;
    flaky: Set<string>;
}

export interface Access {
    subject: string;
    participants: string[];
    closedReason: ThreadDto["closedReason"];
}

const CLOSED: readonly LoadStatus[] = ["Paid", "Closed", "Cancelled", "Expired"];
const holder = globalThis as typeof globalThis & { haulrMessaging?: MessagingStore };

export const threadIdOf = (reference: string) => `thr_${reference}`;
export const readKey = (threadId: string, userId: string) => `${threadId}:${userId}`;

const seed = (): MessagingStore => {
    const now = new Date().getTime();
    const store: MessagingStore = { threads: new Map(), messages: new Map(), reads: new Map(), attachments: new Map(), blobs: new Map(), flaky: new Set() };
    MOCK_THREADS.forEach(({ kind, reference, messages, read }) => {
        const id = threadIdOf(reference);
        const seeded = messages.map(({ author, minutesAgo, body }, index): MockMessage => ({
            id: `msg_${reference}_${index}`,
            clientId: `seed_${reference}_${index}`,
            threadId: id,
            authorId: author,
            body,
            attachmentIds: [],
            sentAt: now - minutesAgo * TIME_MS.minute,
        }));
        store.threads.set(id, { id, kind, reference, createdAt: seeded[0]?.sentAt ?? now });
        seeded.forEach((message) => store.messages.set(message.id, message));
        Object.entries(read).forEach(([userId, index]) => {
            const message = index === undefined ? undefined : seeded[index];
            if (message) store.reads.set(readKey(id, userId), message.sentAt);
        });
    });
    return store;
};

export const messagingStore = () => (holder.haulrMessaging ??= seed());

export const ensureThread = (kind: ThreadKind, reference: string) => {
    const { threads } = messagingStore();
    const id = threadIdOf(reference);
    const found = threads.get(id);
    if (found) return found;
    const thread = { id, kind, reference, createdAt: new Date().getTime() };
    threads.set(id, thread);
    return thread;
};

export const callerFor = (user: MockUser): MockCaller => {
    const organisation = mockStore().memberships.get(user.email) ?? null;
    return { user, organisation, side: organisation ? MOCK_ORGANISATIONS[organisation].side : null, staff: hasAnyRole(user.roles, ROLE_GROUPS.internal) };
};

const cityOf = (facility: string) => MOCK_FACILITIES[facility].city;

export const accessOf = (caller: MockCaller, { kind, reference }: Pick<MockThread, "kind" | "reference">): Access | null => {
    if (kind === "load") {
        const load = freightStore().loads.get(reference);
        const driver = load !== undefined && hasAnyRole(caller.user.roles, ROLE_GROUPS.driver) && load.driver === caller.user.id;
        if (!load || (!sees(caller)(load) && !driver)) return null;
        const parties = [load.shipper, ...(load.carrier ? [load.carrier] : [])].map((organisation) => MOCK_ORGANISATIONS[organisation].name);
        const lane = `${cityOf(load.stops[0].facility)} → ${cityOf(load.stops[load.stops.length - 1].facility)}`;
        return { subject: `${load.id} · ${lane}`, participants: [...parties, MOCK_MESSAGING.haulr], closedReason: CLOSED.includes(load.status) ? "loadClosed" : null };
    }
    const ticket = mockStore().tickets.get(reference);
    if (!ticket || (!caller.staff && ticket.owner !== caller.user.email)) return null;
    const owner = mockStore().memberships.get(ticket.owner);
    const requester = owner ? MOCK_ORGANISATIONS[owner].name : ticket.owner;
    return { subject: `${ticket.reference} · ${ticket.subject}`, participants: [requester, MOCK_MESSAGING.support], closedReason: ticket.status === "resolved" ? "ticketClosed" : null };
};

export const participantsOf = (thread: MockThread) => [...mockStore().users.values()].filter((user) => accessOf(callerFor(user), thread) !== null);
