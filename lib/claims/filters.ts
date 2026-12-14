import type { z } from "zod";
import { appRoutes } from "@/lib/app-routes";
import type { ClaimFilterKey, ClaimFilters } from "@/lib/types";
import { queryString } from "@/lib/utils/query-string";
import { claimListQuerySchema } from "@/lib/validations/claims";

export const CLAIM_FILTER_KEYS: readonly ClaimFilterKey[] = ["status", "type", "turn", "load"];

export const NO_CLAIM_FILTERS: ClaimFilters = { status: null, type: null, turn: null, load: null };

type Search = Record<string, string | string[] | undefined>;

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export const claimFiltersOf = (search: Search) => {
    let adjusted = false;
    const valid = <T>(schema: z.ZodType<T | undefined>, key: ClaimFilterKey): T | null => {
        const raw = single(search[key]);
        if (raw === undefined || raw === "") return null;
        const parsed = schema.safeParse(raw);
        if (parsed.success && parsed.data !== undefined) return parsed.data;
        adjusted = true;
        return null;
    };
    const { shape } = claimListQuerySchema;
    const filters: ClaimFilters = { status: valid(shape.status, "status"), type: valid(shape.type, "type"), turn: valid(shape.turn, "turn"), load: valid(shape.load, "load") };
    return { filters, adjusted };
};

export const claimsHref = (filters: ClaimFilters) =>
    `${appRoutes.claims()}${queryString({ status: filters.status ?? undefined, type: filters.type ?? undefined, turn: filters.turn ?? undefined, load: filters.load ?? undefined })}`;

export const filtered = (filters: ClaimFilters) => CLAIM_FILTER_KEYS.some((key) => filters[key] !== null);
