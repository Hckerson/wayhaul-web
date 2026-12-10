"use client";
import { ArrowRight } from "@carbon/icons-react";
import ButtonLink from "@/components/ui/button-link";
import Panel from "@/components/ui/panel";
import { useSession } from "@/components/providers/session-provider";
import { appRoutes } from "@/lib/app-routes";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import type { LoadDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import { useLoad } from "@/lib/hooks/use-loads";
import { stopMoment } from "@/lib/loads/view";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    initial: LoadDto;
}

const { load: copy } = AMENDMENT_COPY;

export default function LoadAmendment({ initial }: Props) {
    const { data: load = initial } = useLoad(initial.id, initial);
    const roles = useSession()?.roles ?? [];
    const open = load.openAmendment;

    if (!open) return null;

    const time = stopMoment(open.respondBy, load.stops[0].facility.timeZone);
    const message = open.lapsed
        ? fillTemplate(copy.lapsed, { time })
        : open.stage === "approval"
          ? copy.approval
          : hasAnyRole(roles, ROLE_GROUPS.carrier)
            ? fillTemplate(copy.carrier, { shipper: load.shipper.name, time })
            : fillTemplate(copy.shipper, { carrier: load.carrier?.name ?? "", time });

    return (
        <Panel label={copy.label} className="border-l-accent border-l-2">
            <p className="text-text text-xs leading-relaxed">{message}</p>
            <ButtonLink href={appRoutes.amendment(load.id, open.id)} tone="accent" size="sm" trailing={ArrowRight} className="self-start">
                {copy.review}
            </ButtonLink>
        </Panel>
    );
}
