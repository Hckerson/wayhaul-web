import type { FacilityOptionDto, FleetPlaceDto, TenderRuleDto } from "@/lib/contract/schemas";
import { RULES_COPY, TENDER_COPY } from "@/lib/data/tenders/copy";
import type { TenderRuleDraft, TenderStrategy } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { TENDER } from "@/lib/tenders/constants";

const key = ({ city, region }: FleetPlaceDto) => `${city.trim().toLowerCase()}|${region.trim().toLowerCase()}`;

export const samePlace = (first: FleetPlaceDto, second: FleetPlaceDto) => key(first) === key(second);

export const ruleForLane = (rules: readonly TenderRuleDto[], origin: FleetPlaceDto, destination: FleetPlaceDto) =>
    rules.find((rule) => samePlace(rule.origin, origin) && samePlace(rule.destination, destination)) ?? null;

export const eligibleSteps = (rule: TenderRuleDto) => rule.sequence.filter((step) => step.eligible);

export const waterfallMinutes = (rule: TenderRuleDto) => eligibleSteps(rule).length * rule.windowMinutes;

export const defaultStrategy = (rule: TenderRuleDto | null): TenderStrategy => {
    if (!rule || eligibleSteps(rule).length === 0) return "openMarket";
    return rule.fallback === "openMarket" ? "both" : "waterfall";
};

export const placeText = ({ city, region }: FleetPlaceDto) => `${city}, ${region}`;

export const draftOf = (rule: TenderRuleDto | null): TenderRuleDraft => ({
    ruleId: rule?.id ?? null,
    version: rule?.version ?? 0,
    origin: rule?.origin ?? null,
    destination: rule?.destination ?? null,
    carrierIds: rule?.sequence.map((step) => step.carrier.id) ?? [],
    windowMinutes: String(rule?.windowMinutes ?? TENDER.window.default),
    fallback: rule?.fallback ?? "openMarket",
});

export const placeValue = ({ city, region }: FleetPlaceDto) => `${city}|${region}`;

const { errors } = RULES_COPY.editor;

export const ruleProblems = ({ origin, destination, carrierIds, windowMinutes }: TenderRuleDraft) => {
    const minutes = Number(windowMinutes);
    const windowOk = /^\d+$/.test(windowMinutes.trim()) && minutes >= TENDER.window.min && minutes <= TENDER.window.max;
    return {
        lane: origin && destination ? undefined : errors.lane,
        sequence: carrierIds.length === 0 ? errors.empty : new Set(carrierIds).size !== carrierIds.length ? errors.duplicate : undefined,
        window: windowOk ? undefined : fillTemplate(errors.window, { min: String(TENDER.window.min), max: String(TENDER.window.max) }),
    };
};

export const laneLabel = (origin: FleetPlaceDto, destination: FleetPlaceDto) => fillTemplate(RULES_COPY.lane, { from: placeText(origin), to: placeText(destination) });

export const facilityPlaces = (facilities: readonly FacilityOptionDto[]): FleetPlaceDto[] =>
    [...new Map(facilities.map(({ city, region }) => [key({ city, region }), { city, region }])).values()].sort((first, second) => first.city.localeCompare(second.city));

export const tenderDetail = (rule: TenderRuleDto | null, strategy: TenderStrategy) =>
    fillTemplate(TENDER_COPY.choice.details[strategy], { count: String(rule ? eligibleSteps(rule).length : 0), minutes: String(rule ? waterfallMinutes(rule) : 0) });
