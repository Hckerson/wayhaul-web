import type { z } from "zod";
import type { PartyDto } from "@/lib/contract/schemas";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import type { AppliedFilter, SettlementFilters, SettlementListParams, SettlementParam } from "@/lib/types";
import { formatBound, toDateValue } from "@/lib/utils/date-value";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";
import { settlementParamSchema } from "@/lib/validations/settlements";

type SearchParams = Record<string, string | string[] | undefined>;

const { chips, dates } = SETTLEMENTS_COPY;

export const NO_SETTLEMENT_FILTERS: SettlementFilters = { tab: "all", eligible: false, from: null, to: null, dateField: "expected", load: "", shipper: null, sort: null };

export const parseSettlementSearch = (raw: SearchParams) => {
    const reset: SettlementParam[] = [];
    const read = <T,>(key: SettlementParam, schema: z.ZodType<T>) => {
        const value = raw[key];
        if (value === undefined) return null;
        const parsed = schema.safeParse(value);
        if (!parsed.success) reset.push(key);
        return parsed.success ? parsed.data : null;
    };
    const { shape } = settlementParamSchema;
    let from = read("from", shape.from);
    let to = read("to", shape.to);
    if (from && to && from > to) {
        reset.push("from", "to");
        from = null;
        to = null;
    }
    const filters: SettlementFilters = {
        tab: read("status", shape.status) ?? NO_SETTLEMENT_FILTERS.tab,
        eligible: read("eligible", shape.eligible) !== null,
        from,
        to,
        dateField: read("dateField", shape.dateField) ?? NO_SETTLEMENT_FILTERS.dateField,
        load: read("load", shape.load) ?? NO_SETTLEMENT_FILTERS.load,
        shipper: read("shipper", shape.shipper),
        sort: read("sort", shape.sort),
    };
    return { filters, reset };
};

export const settlementListParams = ({ tab, eligible, from, to, dateField, load, shipper, sort }: SettlementFilters): SettlementListParams => ({
    status: tab === "all" ? undefined : tab,
    eligible: eligible || undefined,
    from: from ?? undefined,
    to: to ?? undefined,
    dateField: from || to ? dateField : undefined,
    load: load || undefined,
    shipper: shipper ?? undefined,
    sort: sort ?? undefined,
});

export const settlementsQuery = (filters: SettlementFilters) => queryString(settlementListParams(filters));

export const settlementsHref = (base: string, next: Partial<SettlementFilters>) => `${base}${settlementsQuery({ ...NO_SETTLEMENT_FILTERS, ...next })}`;

export const settlementRefinements = ({ eligible, from, to, load, shipper }: SettlementFilters) => [eligible, from || to, load, shipper].filter(Boolean).length;

export const settlementPanelCount = ({ from, to, shipper }: SettlementFilters) => [from || to, shipper].filter(Boolean).length;

export const SETTLEMENT_PANEL_CLEARED: Partial<SettlementFilters> = { from: null, to: null, shipper: null };

const day = (value: string | null) => {
    const date = toDateValue(value, null);
    return date ? formatBound(date, null) : "";
};

const dateChip = ({ from, to, dateField }: SettlementFilters) => {
    const field = dates.field[dateField];
    if (from && to) return fillTemplate(chips.between, { field, from: day(from), to: day(to) });
    if (from) return fillTemplate(chips.since, { field, from: day(from) });
    return to ? fillTemplate(chips.until, { field, to: day(to) }) : null;
};

export const settlementChips = (filters: SettlementFilters, shippers: readonly PartyDto[]): AppliedFilter<SettlementParam>[] => {
    const entries: [SettlementParam, string | null][] = [
        ["from", dateChip(filters)],
        ["load", filters.load ? fillTemplate(chips.load, { load: filters.load }) : null],
        ["shipper", filters.shipper ? (shippers.find((party) => party.id === filters.shipper)?.name ?? filters.shipper) : null],
        ["eligible", filters.eligible ? SETTLEMENTS_COPY.eligibleOnly : null],
    ];
    return entries.flatMap(([id, label]) => (label ? [{ id, label }] : []));
};

const CLEARED: Partial<Record<SettlementParam, Partial<SettlementFilters>>> = {
    from: { from: null, to: null },
    load: { load: "" },
    shipper: { shipper: null },
    eligible: { eligible: false },
};

export const withoutSettlementFilter = (id: SettlementParam): Partial<SettlementFilters> => CLEARED[id] ?? {};
