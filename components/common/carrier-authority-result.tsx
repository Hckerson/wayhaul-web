"use client";
import Button from "@/components/ui/button";
import ButtonLink from "@/components/ui/button-link";
import { appRoutes } from "@/lib/app-routes";
import type { LookupOutcome } from "@/lib/hooks/use-authority-step";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";
import { shortDay } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    outcome: NonNullable<LookupOutcome>;
    onManual: () => void;
    onReject: () => void;
}

const copy = CARRIER_COPY.authority;
const NOTICE = "flex flex-col gap-2 border px-3 py-2.5 text-xs";

export default function CarrierAuthorityResult({ outcome, onManual, onReject }: Props) {
    if (outcome.kind === "found" && outcome.record.status === "inactive") {
        return (
            <div role="alert" className={`border-signal-danger-edge bg-signal-danger-wash ${NOTICE}`}>
                <p className="text-text font-medium">{copy.inactiveTitle}</p>
                <p className="text-text-secondary">{`${outcome.record.legalName}: ${outcome.record.inactiveReason ?? ""}`}</p>
                <p className="text-text-secondary text-pretty">{copy.inactiveBody}</p>
            </div>
        );
    }

    if (outcome.kind === "found") {
        const { record } = outcome;
        return (
            <div role="status" className={`border-border-dark ${NOTICE}`}>
                <p className="haulr-label text-text-muted">{copy.confirmTitle}</p>
                <p className="text-text text-sm font-medium">{record.legalName}</p>
                <p className="text-text-secondary">{`${record.address.line1}, ${record.address.city}, ${record.address.region} ${record.address.postalCode}`}</p>
                <p className="text-text-muted">{`USDOT ${record.usdot} · ${record.mc} · ${copy.types[record.authorityType]} · ${fillTemplate(copy.registered, { date: shortDay(record.registeredAt) })}`}</p>
                <div>
                    <Button tone="quiet" size="sm" onPress={onReject}>
                        {copy.notMine}
                    </Button>
                </div>
            </div>
        );
    }

    const message = outcome.kind === "other" ? outcome.message : copy[outcome.kind];
    return (
        <div role="alert" className={`border-signal-warning-edge bg-signal-warning-wash ${NOTICE}`}>
            <p className="text-text text-pretty">{message}</p>
            <div className="flex flex-wrap gap-2">
                {outcome.kind === "taken" ? (
                    <ButtonLink href={appRoutes.support()} tone="outline" size="sm">
                        {copy.support}
                    </ButtonLink>
                ) : (
                    <Button tone="outline" size="sm" onPress={onManual}>
                        {copy.manual}
                    </Button>
                )}
            </div>
        </div>
    );
}
