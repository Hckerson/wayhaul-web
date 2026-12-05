import { MOCK_WATCHES } from "@/lib/data/mocks/saved";
import type { MockCarrierMarks } from "@/lib/types";

const holder = globalThis as typeof globalThis & { haulrCarrierMarks?: MockCarrierMarks; haulrWatchSeeded?: Set<string> };

export const carrierMarks = (): MockCarrierMarks => {
    const marks = (holder.haulrCarrierMarks ??= { dismissed: new Map(), watched: new Map() });
    const seeded = (holder.haulrWatchSeeded ??= new Set());
    Object.entries(MOCK_WATCHES)
        .filter(([user]) => !seeded.has(user))
        .forEach(([user, loads]) => {
            seeded.add(user);
            loads.forEach((load) => marksOf(marks.watched, user).add(load));
        });
    return marks;
};

export const marksOf = (marks: Map<string, Set<string>>, userId: string) => {
    const found = marks.get(userId) ?? new Set<string>();
    marks.set(userId, found);
    return found;
};
