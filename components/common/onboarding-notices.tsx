"use client";
import ButtonLink from "@/components/ui/button-link";
import type { ShipperOnboardingDto } from "@/lib/contract/schemas";
import { appRoutes } from "@/lib/app-routes";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { fillTemplate } from "@/lib/utils/fill-template";
import { formatDistanceToNow } from "date-fns";

interface Props {
    data: ShipperOnboardingDto;
}

const copy = ONBOARDING_COPY;

export default function OnboardingNotices({ data }: Props) {
    const expected = data.screening.expectedBy
        ? formatDistanceToNow(new Date(data.screening.expectedBy), {
              addSuffix: true,
          })
        : "";

    return (
        <div className="flex flex-col gap-2 empty:hidden">
            {data.viewAs ? (
                <div role="note" className="border-signal-info-edge bg-signal-info-wash flex flex-col gap-1 border px-3 py-2.5 text-xs">
                    <p className="text-text font-medium">{copy.viewAs.title}</p>
                    <p className="text-text-secondary">
                        {fillTemplate(copy.viewAs.body, {
                            organisation: data.organisation.name,
                        })}
                    </p>
                </div>
            ) : null}
            {data.screening.state === "review" ? (
                <div role="status" className="border-signal-warning-edge bg-signal-warning-wash flex flex-col gap-1 border px-3 py-2.5 text-xs">
                    <p className="text-text font-medium">{copy.screening.title}</p>
                    <p className="text-text-secondary text-pretty">{fillTemplate(copy.screening.body, { time: expected })}</p>
                </div>
            ) : null}
            {!data.canPost && !data.viewAs ? (
                <div className="border-border flex flex-wrap items-center justify-between gap-3 border px-3 py-2.5 text-xs">
                    <p className="text-text-secondary text-pretty">{copy.quoteMeanwhile}</p>
                    <ButtonLink href={appRoutes.postLoad()} tone="quiet" size="sm">
                        {copy.quoteLink}
                    </ButtonLink>
                </div>
            ) : null}
        </div>
    );
}
