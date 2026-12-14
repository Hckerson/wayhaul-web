import type { CoverageRiskItemDto } from "@/lib/contract/schemas";
import { TIME_MS } from "@/lib/constants";
import { shortMoment } from "@/lib/loads/shipments";
import type { RiskBand, SignalTone } from "@/lib/types";
import { UI_LOCALE } from "@/lib/ui/constants";
import { zoneLabel } from "@/lib/utils/date-value";

const relative = new Intl.RelativeTimeFormat(UI_LOCALE, { style: "short", numeric: "always" });

export const RISK_TONES: Record<RiskBand, SignalTone> = { high: "danger", medium: "warning", low: "muted" };

export const pickupWindow = ({ pickupStart, pickupEnd, timeZone }: Pick<CoverageRiskItemDto, "pickupStart" | "pickupEnd" | "timeZone">) =>
    `${shortMoment(pickupStart, timeZone)} – ${shortMoment(pickupEnd, timeZone)} ${zoneLabel(timeZone)}`;

export const timeLeft = (pickupStart: string, now: number) => {
    const minutes = Math.max(0, Math.round((Date.parse(pickupStart) - now) / TIME_MS.minute));
    return minutes < 120 ? relative.format(minutes, "minute") : relative.format(Math.round(minutes / 60), "hour");
};
