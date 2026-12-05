import type { MockSavedSearchSpec } from "@/lib/types";

export const MOCK_WATCHES: Readonly<Record<string, readonly string[]>> = {
    usr_carrier: ["HL-4XN7TD2Q", "HL-7QH3WL9P", "HL-6NX2HV9T", "HL-9TQ3VD6J"],
};

export const MOCK_VERIFIED_PHONES: ReadonlySet<string> = new Set(["usr_bluemesa"]);

export const MOCK_SAVED_SEARCHES: readonly MockSavedSearchSpec[] = [
    {
        id: "ss_dallas_dry",
        owner: "usr_carrier",
        name: "Dallas dry van",
        query: "origin=Dallas%2C+TX&originRadius=100&equipment=dry-van",
        channels: ["inApp", "email"],
        frequency: "instant",
        viewedHoursAgo: 30,
        ageDays: 21,
    },
    {
        id: "ss_chicago_reefer",
        owner: "usr_carrier",
        name: "Chicago reefer",
        query: "origin=Chicago%2C+IL&equipment=reefer",
        channels: ["email"],
        frequency: "daily",
        pausedForDays: 6,
        viewedHoursAgo: 2,
        ageDays: 45,
    },
    {
        id: "ss_denver_flatbed",
        owner: "usr_carrier",
        name: "Denver flatbed",
        query: "origin=Denver%2C+CO&originRadius=250&equipment=flatbed",
        channels: ["inApp"],
        frequency: "hourly",
        viewedHoursAgo: 10,
        ageDays: 9,
    },
];

export const MOCK_SAVED_MESSAGES = {
    missing: "This saved search was deleted.",
    changed: "This saved search changed in another session.",
    limit: "You have {limit} saved searches, the most allowed. Delete one to save another.",
    duplicate: "You already have a saved search with that name.",
    channel: "Choose at least one way to be alerted, or pause alerts.",
    sms: "Text alerts need a verified phone number.",
    watchLimit: "You're watching {limit} loads, the most allowed.",
} as const;
