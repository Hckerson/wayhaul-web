import { VETTING } from "@/lib/compliance/constants";
import type { AuditChangeDto, CarrierVettingDto, VettingInsuranceDto, VettingMismatchDto } from "@/lib/contract/schemas";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { DECISION_COPY, HISTORY_COPY } from "@/lib/data/compliance/decision-copy";
import { COMPANY_DOCUMENTS } from "@/lib/documents/constants";
import type { SignalTone, VettingDecision, VettingRequestedKey, VettingStatus } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

export const vettingTime = (iso: string) => dateFormatter(iso, VETTING.dateTimeFormat);
export const vettingDay = (iso: string) => dateFormatter(iso, VETTING.dateFormat);

export const STATUS_TONES: Record<VettingStatus, SignalTone> = {
    NotStarted: "muted",
    InProgress: "info",
    PendingReview: "warning",
    InfoRequested: "info",
    Approved: "success",
    Rejected: "danger",
    Suspended: "danger",
};

const counted = (count: number, forms: { zero: string; one: string; other: string }) => (count === 0 ? forms.zero : pluralize(count, forms));

export const bookedText = (count: number) => counted(count, VETTING_COPY.header.booked);

export const mismatchText = ({ field, submitted, registry }: VettingMismatchDto) => fillTemplate(VETTING_COPY.authority.mismatch, { field: VETTING_COPY.authority.fields[field], submitted, registry });

const money = (cents: number) => formatMoney(cents, COMPANY_DOCUMENTS.minimums.currency);

export const coverageText = ({ kind, coverageCents, minimumCents }: VettingInsuranceDto) => {
    const values = { kind: VETTING_COPY.documents.kinds[kind], minimum: money(minimumCents) };
    return coverageCents === null ? fillTemplate(VETTING_COPY.documents.noCoverage, values) : fillTemplate(VETTING_COPY.documents.coverage, { ...values, coverage: money(coverageCents) });
};

export const itemsText = (keys: readonly VettingRequestedKey[]) => keys.map((key) => VETTING_COPY.items[key]).join(", ");

export const consequenceText = (decision: VettingDecision, vetting: CarrierVettingDto, requested: readonly VettingRequestedKey[]) => {
    const { confirm } = DECISION_COPY;
    return fillTemplate(confirm[decision], { carrier: vetting.carrier.name, items: itemsText(requested), loads: counted(vetting.bookedLoads, confirm.loads) });
};

const statusWord = (value: string | null) => {
    if (value === null) return HISTORY_COPY.blank;
    return Object.entries(VETTING_COPY.status).find(([key]) => key === value)?.[1] ?? value;
};

export const changeText = ({ field, before, after }: AuditChangeDto) => fillTemplate(HISTORY_COPY.change, { field, before: statusWord(before), after: statusWord(after) });

export const reasonWord = (reason: string) => {
    const [code, ...rest] = reason.split(": ");
    const known = Object.entries(DECISION_COPY.reasons).find(([key]) => key === code);
    return known ? `${known[1]}: ${rest.join(": ")}` : reason;
};

export const actionLabel = (action: string) => Object.entries(HISTORY_COPY.actions).find(([key]) => key === action)?.[1] ?? action;
