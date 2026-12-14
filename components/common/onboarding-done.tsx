"use client";
import { ArrowRight } from "@carbon/icons-react";
import ButtonLink from "@/components/ui/button-link";
import HudCorners from "@/components/ui/hud-corners";
import type { ShipperOnboardingDto } from "@/lib/contract/schemas";
import { appRoutes } from "@/lib/app-routes";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    data: ShipperOnboardingDto;
}

const copy = ONBOARDING_COPY.done;

const waitingOn = (data: ShipperOnboardingDto) => {
    if (data.screening.state === "review") return copy.reasons.screening;
    if (data.billing.option === "prepay") return copy.reasons.method;
    return copy.reasons.credit;
};

export default function OnboardingDone({ data }: Props) {
    const active = data.status === "active";

    return (
        <section aria-labelledby="onboarding-done" className="border-border-dark bg-background relative flex flex-col gap-3 border p-4">
            <HudCorners />
            <h1 id="onboarding-done" className="text-text text-h5 tracking-tight">
                {fillTemplate(active ? copy.title : copy.pendingTitle, {
                    organisation: data.organisation.name,
                })}
            </h1>
            <p role="status" className="text-text-secondary max-w-prose text-sm text-pretty">
                {active
                    ? copy.body
                    : fillTemplate(copy.pendingPost, {
                          reason: waitingOn(data),
                      })}
            </p>
            <div className="flex flex-wrap gap-2">
                <ButtonLink href={appRoutes.postLoad()} tone="ink" trailing={ArrowRight}>
                    {active ? copy.primary : ONBOARDING_COPY.quoteLink}
                </ButtonLink>
                <ButtonLink href={appRoutes.shipperHome()} tone="outline">
                    {copy.secondary}
                </ButtonLink>
            </div>
        </section>
    );
}
