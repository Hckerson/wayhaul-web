"use client";
import { useState } from "react";
import { TrashCan } from "@carbon/icons-react";
import { preferredCarrierColumns } from "@/components/common/preferred-carrier-columns";
import PreferredAdd from "@/components/common/preferred-add";
import { useAnnounce } from "@/components/providers/announcer-provider";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import DataTable from "@/components/ui/data-table";
import type { PreferredCarrierDto, TenderRuleDto } from "@/lib/contract/schemas";
import { PREFERRED_COPY, RULES_COPY } from "@/lib/data/tenders/copy";
import { usePreferredActions, usePreferredCarriers } from "@/lib/hooks/use-preferred-carriers";
import { placeText } from "@/lib/tenders/view";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    admin: boolean;
    rules: readonly TenderRuleDto[];
}

const copy = PREFERRED_COPY;

const lanesOf = (carrierId: string, rules: readonly TenderRuleDto[]) =>
    rules.filter((rule) => rule.sequence.some((step) => step.carrier.id === carrierId)).map((rule) => fillTemplate(RULES_COPY.lane, { from: placeText(rule.origin), to: placeText(rule.destination) }));

export default function PreferredRoster({ admin, rules }: Props) {
    const roster = usePreferredCarriers();
    const { remove } = usePreferredActions();
    const announce = useAnnounce();
    const [removing, setRemoving] = useState<PreferredCarrierDto | null>(null);
    const lanes = removing ? lanesOf(removing.carrier.id, rules) : [];
    const failure = failureFrom(remove.error);

    const confirm = () => {
        if (!removing) return;
        const name = removing.carrier.name;
        remove.mutate(removing.carrier.id, {
            onSuccess: () => {
                setRemoving(null);
                announce({ message: fillTemplate(copy.remove.done, { name }) });
            },
        });
    };

    return (
        <>
            <DataTable
                caption={copy.roster}
                count={roster.data?.length}
                tools={admin ? <PreferredAdd /> : <p className="text-text-muted text-xs">{copy.readOnly}</p>}
                columns={preferredCarrierColumns}
                rows={roster.data ?? []}
                rowKey={(row) => row.carrier.id}
                rowLabel={(row) => row.carrier.name}
                menu={admin ? { items: () => [{ id: "remove", label: copy.remove.menu, icon: TrashCan, destructive: true }], onAction: (row) => setRemoving(row) } : undefined}
                loading={roster.isPending}
                failed={roster.isError}
                onRetry={() => void roster.refetch()}
                empty={copy.empty}
            />
            <ConfirmDialog
                isOpen={removing !== null}
                onOpenChange={(open) => (open ? undefined : setRemoving(null))}
                title={fillTemplate(copy.remove.title, { name: removing?.carrier.name ?? "" })}
                consequence={fillTemplate(copy.remove.consequence, { lanes: lanes.length > 0 ? fillTemplate(copy.remove.lanes, { list: lanes.join("; ") }) : copy.remove.noLanes })}
                confirmLabel={copy.remove.confirm}
                cancelLabel={copy.remove.cancel}
                destructive
                pending={remove.isPending}
                error={failure ? errorMessage(failure) : undefined}
                onConfirm={confirm}
            />
        </>
    );
}
