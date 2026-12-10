"use client";
import LoadPosition from "@/components/common/load-position";
import Panel from "@/components/ui/panel";
import { useSession } from "@/components/providers/session-provider";
import { can } from "@/lib/auth/capabilities";
import type { AmendmentDto, LoadDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import { useLoadPositions } from "@/lib/hooks/use-load-positions";
import { reachability, reassignment } from "@/lib/loads/amendments";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    amendment: AmendmentDto;
    load: LoadDto;
}

const { trip: copy } = AMENDMENT_COPY;
const UNDECIDED: readonly AmendmentDto["status"][] = ["open", "pendingApproval"];

export default function AmendmentTrip({ amendment, load }: Props) {
    const roles = useSession()?.roles ?? [];
    const undecided = UNDECIDED.includes(amendment.status);
    const tracked = can(roles, "viewLiveLocation") && undecided && load.assignment !== null;
    const positions = useLoadPositions(load.id, tracked);

    if (!undecided) return null;

    const { assignment } = load;
    const reassign = reassignment(load, amendment.terms);

    return (
        <Panel label={copy.label}>
            {assignment ? (
                <>
                    <p className="text-text text-xs">{fillTemplate(copy.driver, { driver: assignment.driverName, truck: assignment.truckUnit })}</p>
                    {tracked ? <LoadPosition load={load} positions={positions.data} /> : null}
                    <p className="border-border text-text border-t pt-3 text-xs">{reachability(load, amendment.terms, positions.data?.eta ?? load.eta)}</p>
                </>
            ) : (
                <p className="text-text-secondary text-xs">{copy.noDriver}</p>
            )}
            {reassign ? <p className="text-signal-warning text-xs">{reassign}</p> : null}
        </Panel>
    );
}
