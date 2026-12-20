import { TIME_MS } from "@/lib/constants";
import type { MockTicket, MockTicketSeed } from "@/lib/types";

const ago = (now: number, minutes: number) => new Date(now - minutes * TIME_MS.minute).toISOString();

export const seedTicket = ({ minutesAgo, respondedMinutesAgo, ...seed }: MockTicketSeed, now = new Date().getTime()): MockTicket => ({
    ...seed,
    createdAt: ago(now, minutesAgo),
    updated: ago(now, respondedMinutesAgo ?? minutesAgo),
    firstResponseAt: respondedMinutesAgo === null ? null : ago(now, respondedMinutesAgo),
    version: 1,
});
