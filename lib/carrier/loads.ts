import type { LoadCountDto } from "@/lib/contract/schemas";
import type { CarrierLoadFilters, CarrierLoadStage, LoadListParams, LoadStatus } from "@/lib/types";
import { queryString } from "@/lib/utils/query-string";

export const CARRIER_LOAD_STAGES = ["all", "needsDriver", "upcoming", "moving", "delivered", "ended"] as const;

const STAGE_STATUSES: Record<Exclude<CarrierLoadStage, "all">, readonly LoadStatus[]> = {
    needsDriver: ["Booked"],
    upcoming: ["Dispatched"],
    moving: ["AtPickup", "InTransit", "AtDelivery"],
    delivered: ["Delivered", "PodVerified", "Invoiced", "Paid"],
    ended: ["Closed", "Cancelled"],
};

export const NO_CARRIER_FILTERS: CarrierLoadFilters = {
    stage: "all",
    q: "",
    exceptions: false,
    from: null,
    to: null,
    dateField: "pickup",
    shipper: null,
    driver: null,
    sort: null,
};

const sameSet = (first: readonly string[], second: ReadonlySet<string>) => first.length === second.size && first.every((item) => second.has(item));

export const carrierStageOf = (status: string | null, needsAssignment: boolean): CarrierLoadStage | null => {
    if (needsAssignment) return "needsDriver";
    if (!status) return "all";
    const wanted = new Set(status.split(",").filter(Boolean));
    return CARRIER_LOAD_STAGES.find((stage) => stage !== "all" && stage !== "needsDriver" && sameSet(STAGE_STATUSES[stage], wanted)) ?? null;
};

export const carrierStageCount = (stage: CarrierLoadStage, counts: readonly LoadCountDto[]) => {
    const statuses: readonly LoadStatus[] = stage === "all" ? counts.map((entry) => entry.status) : STAGE_STATUSES[stage];
    return counts.filter((entry) => statuses.includes(entry.status)).reduce((sum, entry) => sum + entry.count, 0);
};

export const carrierListParams = ({ stage, q, exceptions, from, to, dateField, shipper, driver, sort }: CarrierLoadFilters): LoadListParams => ({
    status: stage === "all" || stage === "needsDriver" ? undefined : STAGE_STATUSES[stage].join(","),
    needsAssignment: stage === "needsDriver" || undefined,
    q: q || undefined,
    exceptions: exceptions || undefined,
    from: from ?? undefined,
    to: to ?? undefined,
    dateField: from || to ? dateField : undefined,
    shipper: shipper ?? undefined,
    driver: driver ?? undefined,
    sort: sort ?? undefined,
});

export const carrierLoadsQuery = (filters: CarrierLoadFilters) => queryString(carrierListParams(filters));

export const carrierRefinements = ({ q, exceptions, from, to, shipper, driver }: CarrierLoadFilters) => [q, exceptions, from || to, shipper, driver].filter(Boolean).length;

export const carrierPanelCount = ({ exceptions, from, to, shipper, driver }: CarrierLoadFilters) => [exceptions, from || to, shipper, driver].filter(Boolean).length;

export const CARRIER_PANEL_CLEARED: Partial<CarrierLoadFilters> = { exceptions: false, from: null, to: null, shipper: null, driver: null };

export const needsDriverHref = (base: string) => `${base}${queryString({ needsAssignment: true })}`;
