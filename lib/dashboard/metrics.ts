import type { MetricDto } from "@/lib/contract/schemas";
import { METRICS_COPY } from "@/lib/data/dashboard/copy";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

const HOUR_DIGITS = 1;

export const formatMetric = (unit: MetricDto["unit"], value: number, currency: string) => {
    if (unit === "percent") return `${Math.round(value)}%`;
    if (unit === "cents") return formatMoney(Math.round(value), currency);
    if (unit === "centsPerMile") return fillTemplate(METRICS_COPY.perMile, { amount: formatMoney(Math.round(value), currency) });
    if (unit === "count") return String(Math.round(value));
    if (unit === "minutes") return fillTemplate(METRICS_COPY.minutes, { minutes: String(Math.round(value)) });
    return fillTemplate(METRICS_COPY.hours, { hours: value.toFixed(HOUR_DIGITS) });
};

const formatDelta = (unit: MetricDto["unit"], delta: number, currency: string) =>
    unit === "percent" ? pluralize(Math.round(delta), METRICS_COPY.points) : formatMetric(unit, delta, currency);

export const changeOf = ({ unit, value, previous }: MetricDto, currency: string) => {
    if (value === null || previous === null) return METRICS_COPY.change.none;
    const delta = value - previous;
    const shown = formatDelta(unit, Math.abs(delta), currency);
    if (shown === formatDelta(unit, 0, currency)) return METRICS_COPY.change.flat;
    return fillTemplate(delta > 0 ? METRICS_COPY.change.up : METRICS_COPY.change.down, { delta: shown });
};
