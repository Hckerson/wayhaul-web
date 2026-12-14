import { z } from "zod";
import { TIME_MS } from "@/lib/constants";
import { ONBOARDING } from "@/lib/onboarding/constants";
import type { OnboardingDraft } from "@/lib/types";
import { storage } from "@/lib/utils/local-storage";

const contact = z.object({
    key: z.string(),
    name: z.string(),
    email: z.string(),
    phone: z.string(),
});
const draftSchema = z.object({
    company: z
        .object({
            legalName: z.string(),
            line1: z.string(),
            city: z.string(),
            region: z.string(),
            postalCode: z.string(),
            lanes: z.string(),
            volumeBand: z.enum(["under10", "from10to50", "from50to200", "over200", ""]),
            equipment: z.array(z.enum(["dry-van", "reefer", "flatbed"])),
        })
        .optional(),
    contacts: z.array(contact).optional(),
    option: z.enum(["terms", "prepay"]).nullable().optional(),
    savedAt: z.number(),
});

const keyOf = (organisation: string) => `${ONBOARDING.draftKey}:${organisation}`;

export const readDraft = (organisation: string): OnboardingDraft | null => {
    const raw = storage.getItem(keyOf(organisation));
    if (!raw) return null;
    try {
        const draft = draftSchema.parse(JSON.parse(raw));
        return new Date().getTime() - draft.savedAt > ONBOARDING.draftDays * TIME_MS.day ? null : draft;
    } catch {
        storage.removeItem(keyOf(organisation));
        return null;
    }
};

export const patchDraft = (organisation: string, patch: Omit<OnboardingDraft, "savedAt">) =>
    storage.setItem(
        keyOf(organisation),
        JSON.stringify({
            ...readDraft(organisation),
            ...patch,
            savedAt: new Date().getTime(),
        }),
    );

export const clearDraft = (organisation: string) => storage.removeItem(keyOf(organisation));
