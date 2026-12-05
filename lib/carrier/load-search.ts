import type { z } from "zod";
import type { PartyDto } from "@/lib/contract/schemas";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";
import { carrierStageOf, NO_CARRIER_FILTERS } from "@/lib/carrier/loads";
import type { AppliedFilter, CarrierLoadFilters, CarrierLoadParam } from "@/lib/types";
import { formatBound, toDateValue } from "@/lib/utils/date-value";
import { fillTemplate } from "@/lib/utils/fill-template";
import { carrierLoadParamSchema } from "@/lib/validations/carrier-loads";

type SearchParams = Record<string, string | string[] | undefined>;

const { chips, dates } = CARRIER_LOADS_COPY;

export const parseCarrierLoadSearch = (raw: SearchParams) => {
    const reset: CarrierLoadParam[] = [];
    const read = <T,>(key: CarrierLoadParam, schema: z.ZodType<T>) => {
        const value = raw[key];
        if (value === undefined) return null;
        const parsed = schema.safeParse(value);
        if (!parsed.success) reset.push(key);
        return parsed.success ? parsed.data : null;
    };
    const { shape } = carrierLoadParamSchema;
    const stage = carrierStageOf(read("status", shape.status), read("needsAssignment", shape.needsAssignment) !== null);
    if (stage === null) reset.push("status");
    let from = read("from", shape.from);
    let to = read("to", shape.to);
    if (from && to && from > to) {
        reset.push("from", "to");
        from = null;
        to = null;
    }

    const filters: CarrierLoadFilters = {
        stage: stage ?? NO_CARRIER_FILTERS.stage,
        q: read("q", shape.q) ?? NO_CARRIER_FILTERS.q,
        exceptions: read("exceptions", shape.exceptions) !== null,
        from,
        to,
        dateField: read("dateField", shape.dateField) ?? NO_CARRIER_FILTERS.dateField,
        shipper: read("shipper", shape.shipper),
        driver: read("driver", shape.driver),
        sort: read("sort", shape.sort),
    };
    return { filters, reset };
};

const day = (value: string | null) => {
    const date = toDateValue(value, null);
    return date ? formatBound(date, null) : "";
};

const dateChip = ({ from, to, dateField }: CarrierLoadFilters) => {
    const field = dates.field[dateField];
    if (from && to) return fillTemplate(chips.between, { field, from: day(from), to: day(to) });
    if (from) return fillTemplate(chips.since, { field, from: day(from) });
    return to ? fillTemplate(chips.until, { field, to: day(to) }) : null;
};

const nameOf = (parties: readonly PartyDto[], id: string | null) => (id ? (parties.find((party) => party.id === id)?.name ?? id) : null);

export const carrierChips = (filters: CarrierLoadFilters, shippers: readonly PartyDto[], drivers: readonly PartyDto[]): AppliedFilter<CarrierLoadParam>[] => {
    const entries: [CarrierLoadParam, string | null][] = [
        ["from", dateChip(filters)],
        ["shipper", nameOf(shippers, filters.shipper)],
        ["driver", nameOf(drivers, filters.driver)],
        ["exceptions", filters.exceptions ? CARRIER_LOADS_COPY.exceptionsOnly : null],
    ];
    return entries.flatMap(([id, label]) => (label ? [{ id, label }] : []));
};

const CLEARED: Partial<Record<CarrierLoadParam, Partial<CarrierLoadFilters>>> = {
    from: { from: null, to: null },
    shipper: { shipper: null },
    driver: { driver: null },
    exceptions: { exceptions: false },
};

export const withoutCarrierFilter = (id: CarrierLoadParam): Partial<CarrierLoadFilters> => CLEARED[id] ?? {};
