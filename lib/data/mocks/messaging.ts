import type { MockThreadSeed } from "@/lib/types";

export const MOCK_MESSAGING = {
    flakyWord: "flaky",
    scanSeconds: 4,
    haulr: "Haulr",
    support: "Haulr support",
    linkMinutes: 5,
    storagePath: "/api/mock-storage/attachments",
    messages: {
        missing: "Conversation not found",
        closed: "This conversation is closed",
        empty: "Write a message or attach a file",
        attachment: "An attachment isn't ready or wasn't found",
        unavailable: "Messaging is unavailable right now",
        notUploaded: "The file hasn't reached storage yet",
        mismatch: "The file isn't what its name says it is",
        notReady: "The attachment is still being scanned",
    },
} as const;

export const MOCK_THREADS: readonly MockThreadSeed[] = [
    {
        kind: "load",
        reference: "HL-7K2M9QXA",
        messages: [
            { author: "usr_dispatch", minutesAgo: 190, body: "Morning Ray. Receiving in Dallas says dock 4 closes at 3 pm today. Can your driver make that?" },
            { author: "usr_carrier", minutesAgo: 176, body: "Morning Dana. Dee is past Joplin and running about 40 minutes ahead. She'll make 3 pm with room to spare." },
            { author: "usr_ops", minutesAgo: 120, body: "Haulr operations here. The ETA looks good from tracking. The receiver wants the BOL signed at the gate, not the dock." },
            { author: "usr_dispatch", minutesAgo: 22, body: "Thanks both. Receiving just confirmed they'll hold the door until 3:15." },
        ],
        read: { usr_dispatch: 3, usr_carrier: 2, usr_ops: 3 },
    },
    {
        kind: "load",
        reference: "HL-3RW8TNPE",
        messages: [
            { author: "usr_ops", minutesAgo: 80, body: "Tracking on this reefer has been quiet for over an hour. Can you check in with Marco?" },
            { author: "usr_carrier", minutesAgo: 64, body: "He's in the dead zone past Green River. Last call he was holding 36°F; he'll report at the next fuel stop." },
        ],
        read: { usr_ops: 1, usr_carrier: 1 },
    },
    {
        kind: "load",
        reference: "HL-5HJ2KX8C",
        messages: [
            { author: "usr_driver", minutesAgo: 35, body: "At the gate in Denver. Shipping says the steel won't be loaded until 11." },
            { author: "usr_carrier", minutesAgo: 31, body: "Thanks Ana. Detention starts at 10, so log your wait time in the app." },
        ],
        read: { usr_driver: 1, usr_carrier: 1 },
    },
    {
        kind: "load",
        reference: "HL-7PA4XC8E",
        messages: [
            { author: "usr_dispatch", minutesAgo: 9_000, body: "Delivered and signed for. Thanks for the clean run." },
            { author: "usr_carrier", minutesAgo: 8_950, body: "Anytime. Invoice paperwork is uploaded." },
        ],
        read: { usr_dispatch: 1, usr_carrier: 1 },
    },
    {
        kind: "ticket",
        reference: "TKT-4H2K9Q",
        messages: [
            { author: "usr_dispatch", minutesAgo: 600, body: "Detention isn't on the HL-48213 invoice. The driver waited 3 hours at pickup; the timestamps are in the trip log." },
            { author: "usr_support", minutesAgo: 540, body: "Thanks Dana. I can see the wait in the trip log and have asked billing to reissue the invoice with detention. I'll update you here." },
        ],
        read: { usr_support: 1 },
    },
];
