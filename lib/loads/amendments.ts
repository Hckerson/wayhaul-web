import { TIME_MS } from "@/lib/constants";
import type { AmendmentDto, AmendmentTermDto, AmendmentValueDto, EtaDto, LoadDto, MoneyChangeDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import { LOAD_COPY } from "@/lib/data/loads/copy";
import { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import { amendmentStopTerm } from "@/lib/loads/constants";
import { stopMoment, stopWindow } from "@/lib/loads/view";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

const { comparison, money, trip, decision: decisionCopy, outcomes } = AMENDMENT_COPY;
const MINUTES_PER_HOUR = 60;

const same = (first: AmendmentValueDto, second: AmendmentValueDto) =>
    first.text === second.text && first.start === second.start && first.end === second.end && first.number === second.number;

export const isChanged = ({ current, proposed }: AmendmentTermDto) => !current || !proposed || !same(current, proposed);

const equipmentName = (text: string | null) => EQUIPMENT_TYPES.find((type) => type === text);

export const valueText = (term: AmendmentTermDto, value: AmendmentValueDto | null) => {
    if (!value) return comparison.none;
    if (term.kind === "window" && value.start && value.end && term.timeZone) return stopWindow({ windowStart: value.start, windowEnd: value.end, facility: { timeZone: term.timeZone } });
    if (term.kind === "weight" && value.number !== null) return fillTemplate(comparison.weight, { weight: value.number.toLocaleString() });
    const equipment = term.kind === "equipment" ? equipmentName(value.text) : undefined;
    return equipment ? LOAD_COPY.equipment[equipment] : (value.text ?? comparison.none);
};

export const moneyWords = (label: string, { beforeCents, afterCents }: MoneyChangeDto, currency: string) => {
    const amount = formatMoney(Math.abs(afterCents - beforeCents), currency);
    const template = afterCents > beforeCents ? money.rises : afterCents < beforeCents ? money.falls : money.same;
    return fillTemplate(template, { label, amount, total: formatMoney(afterCents, currency) });
};

const gapText = (ms: number) => {
    const minutes = Math.round(Math.abs(ms) / TIME_MS.minute);
    return minutes < MINUTES_PER_HOUR ? `${minutes} min` : `${Math.round(minutes / MINUTES_PER_HOUR)} h`;
};

export const reachability = (load: LoadDto, terms: readonly AmendmentTermDto[], eta: EtaDto | null) => {
    const departed = new Set(load.stops.flatMap((stop) => (stop.departedAt ? [amendmentStopTerm(stop.id)] : [])));
    const term = terms.find((candidate) => candidate.kind === "window" && !departed.has(candidate.id));
    if (!term) return trip.done;
    if (!isChanged(term) || !term.proposed?.start || !term.proposed.end) return trip.unchanged;
    if (!eta) return trip.noEta;
    const at = Date.parse(eta.at);
    const closes = Date.parse(term.proposed.end);
    const opens = Date.parse(term.proposed.start);
    if (at > closes) return fillTemplate(trip.missed, { stop: term.label, gap: gapText(at - closes) });
    return opens > at ? fillTemplate(trip.opensAfter, { stop: term.label, gap: gapText(opens - at) }) : fillTemplate(trip.inside, { stop: term.label });
};

export const reassignment = (load: LoadDto, terms: readonly AmendmentTermDto[]) => {
    const term = terms.find((candidate) => candidate.kind === "equipment");
    const to = equipmentName(term?.proposed?.text ?? null);
    if (!term || !isChanged(term) || !to || !load.assignment) return null;
    return fillTemplate(trip.reassign, { equipment: LOAD_COPY.equipment[to], truck: load.assignment.truckUnit });
};

export const outcomeLines = ({ status, decision, respondBy }: AmendmentDto, timeZone: string) => {
    if (status === "lapsed") return [fillTemplate(outcomes.lapsed, { time: stopMoment(respondBy, timeZone) })];
    if (!decision) return [];
    const line = fillTemplate(outcomes[decision.outcome], { name: decision.signerName ?? decision.byName, time: stopMoment(decision.at, timeZone), reason: decision.reason ?? "" });
    return decision.cancelledLoad ? [line, outcomes.released] : [line];
};

export const decisionProblem = (error: unknown) => {
    const failure = failureFrom(error);
    if (!failure || failure.errorClass === "validation") return null;
    if (failure.errorClass === "precondition") return decisionCopy.stale;
    return failure.errorClass === "conflict" ? decisionCopy.conflict : errorMessage(failure);
};
