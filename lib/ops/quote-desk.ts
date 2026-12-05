import type { QuoteDeskItemDto } from "@/lib/contract/schemas";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import { QUOTE_DESK, QUOTE_DUE, QUOTE_PARAMS, QUOTE_STATUSES } from "@/lib/ops/constants";
import type { QuoteDeskFilters, QuoteDeskQuery } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

type Search = Record<string, string | string[] | undefined>;

const PERCENT = 100;
const TENTHS = 10;

export const NO_FILTERS: QuoteDeskFilters = { status: ["requested"], equipment: [], due: null };

const listOf = <T extends string>(value: string | string[] | undefined, allowed: readonly T[]) =>
    (typeof value === "string" ? value.split(",") : []).flatMap((part) => allowed.filter((candidate) => candidate === part));

export const parseDeskSearch = (search: Search) => {
    const status = listOf(search[QUOTE_PARAMS.status], QUOTE_STATUSES);
    const due = listOf(search[QUOTE_PARAMS.due], QUOTE_DUE).at(0) ?? null;
    const request = search[QUOTE_PARAMS.request];
    const filters: QuoteDeskFilters = { status: status.length > 0 ? status : NO_FILTERS.status, equipment: listOf(search[QUOTE_PARAMS.equipment], EQUIPMENT_TYPES), due };
    return { filters, request: typeof request === "string" && request ? request : null };
};

export const deskQuery = ({ status, equipment, due }: QuoteDeskFilters): QuoteDeskQuery => ({
    status: [...status],
    equipment: equipment.length > 0 ? [...equipment] : undefined,
    due: due ?? undefined,
});

export const deskSearch = ({ status, equipment, due }: QuoteDeskFilters, request: string | null) =>
    queryString({
        [QUOTE_PARAMS.status]: status.join(",") === NO_FILTERS.status.join(",") ? undefined : status.join(","),
        [QUOTE_PARAMS.equipment]: equipment.length > 0 ? equipment.join(",") : undefined,
        [QUOTE_PARAMS.due]: due ?? undefined,
        [QUOTE_PARAMS.request]: request ?? undefined,
    });

export const filtered = ({ status, equipment, due }: QuoteDeskFilters) => status.join(",") !== NO_FILTERS.status.join(",") || equipment.length > 0 || due !== null;

export const laneOf = ({ origin, destination }: Pick<QuoteDeskItemDto, "origin" | "destination">) =>
    fillTemplate(QUOTE_DESK_COPY.queue.lane, { origin: origin.city, destination: destination.city });

export const marginOf = (priceCents: number, payCents: number) => ({
    cents: priceCents - payCents,
    percent: Math.round(((priceCents - payCents) / priceCents) * PERCENT * TENTHS) / TENTHS,
});

export const validityOptions = (cap: number) => QUOTE_DESK.validityStepHours.filter((hours) => hours <= cap);

export const nextDue = (items: readonly QuoteDeskItemDto[], current: string | null) =>
    items.find((item) => item.id !== current && item.status === "requested" && (item.owner === null || item.owner.mine)) ?? null;
