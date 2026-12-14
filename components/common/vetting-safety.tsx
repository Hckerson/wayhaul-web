import type { VettingSafetyDto } from "@/lib/contract/schemas";
import { vettingDay } from "@/lib/compliance/view";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    safety: VettingSafetyDto;
}

const copy = VETTING_COPY.safety;

export default function VettingSafety({ safety }: Props) {
    const { rating, ratedAt, outOfService, outOfServiceSince, outOfServiceReason } = safety;
    const warning = rating === "Unsatisfactory" || rating === "Conditional";
    const lines = [
        { key: "rating", text: `${copy.rating}: ${ratedAt ? fillTemplate(copy.rated, { rating: copy.ratings[rating], date: vettingDay(ratedAt) }) : copy.unrated}`, alert: warning },
        { key: "order", text: outOfService && outOfServiceSince ? fillTemplate(copy.outOfService, { date: vettingDay(outOfServiceSince), reason: outOfServiceReason ?? "" }) : copy.noOrder, alert: outOfService },
        { key: "inspections", text: fillTemplate(copy.inspections, { count: String(safety.inspections) }), alert: false },
        { key: "vehicle", text: fillTemplate(copy.vehicleRate, { rate: String(safety.vehicleOosRate), national: String(safety.nationalVehicleOosRate) }), alert: safety.vehicleOosRate > safety.nationalVehicleOosRate },
        { key: "driver", text: fillTemplate(copy.driverRate, { rate: String(safety.driverOosRate), national: String(safety.nationalDriverOosRate) }), alert: safety.driverOosRate > safety.nationalDriverOosRate },
    ];

    return (
        <div className="flex flex-col gap-1">
            <h3 className="haulr-label text-text-muted">{copy.label}</h3>
            <ul className="flex flex-col gap-1 text-xs">
                {lines.map(({ key, text, alert }) => (
                    <li key={key} className={alert ? "text-signal-danger" : "text-text-secondary"}>
                        {text}
                    </li>
                ))}
            </ul>
        </div>
    );
}
