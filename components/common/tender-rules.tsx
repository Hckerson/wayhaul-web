"use client";
import { useState } from "react";
import { Add } from "@carbon/icons-react";
import SectionFailure from "@/components/common/section-failure";
import TenderRuleEditor from "@/components/common/tender-rule-editor";
import TenderRuleRow from "@/components/common/tender-rule-row";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import type { FleetPlaceDto, PreferredCarrierDto, TenderRuleDto } from "@/lib/contract/schemas";
import { RULES_COPY } from "@/lib/data/tenders/copy";
import { useTenderRuleActions, useTenderRules } from "@/lib/hooks/use-tender-rules";
import { laneLabel } from "@/lib/tenders/view";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    admin: boolean;
    roster: readonly PreferredCarrierDto[];
    places: readonly FleetPlaceDto[];
}

const copy = RULES_COPY;

export default function TenderRules({ admin, roster, places }: Props) {
    const rules = useTenderRules();
    const { remove } = useTenderRuleActions();
    const announce = useAnnounce();
    const [editing, setEditing] = useState<{ rule: TenderRuleDto | null; key: number } | null>(null);
    const [deleting, setDeleting] = useState<TenderRuleDto | null>(null);
    const list = rules.data ?? [];
    const failure = failureFrom(remove.error);
    const open = (rule: TenderRuleDto | null) => setEditing((current) => ({ rule, key: (current?.key ?? 0) + 1 }));

    const confirmDelete = () => {
        if (!deleting) return;
        const lane = laneLabel(deleting.origin, deleting.destination);
        remove.mutate(
            { ruleId: deleting.id, version: deleting.version },
            {
                onSuccess: () => {
                    setDeleting(null);
                    announce({ message: fillTemplate(copy.deleted, { lane }) });
                },
            },
        );
    };

    return (
        <Panel
            label={copy.title}
            aside={
                <span className="flex items-center gap-3">
                    {rules.data ? <span className="text-text-muted text-xs">{pluralize(list.length, copy.count)}</span> : null}
                    {admin ? (
                        <Button tone="outline" size="sm" icon={Add} onPress={() => open(null)}>
                            {copy.create}
                        </Button>
                    ) : null}
                </span>
            }
        >
            {!rules.data && rules.isError ? <SectionFailure label={copy.title} failure={failureFrom(rules.error)} onRetry={() => void rules.refetch()} /> : null}
            {!rules.data && !rules.isError ? <Skeleton lines={3} /> : null}
            {rules.data && list.length === 0 ? <p className="text-text-secondary text-sm text-pretty">{copy.empty}</p> : null}
            {list.length > 0 ? (
                <ul className="divide-border border-border -my-3 flex flex-col divide-y">
                    {list.map((rule) => (
                        <li key={rule.id}>
                            <TenderRuleRow rule={rule} admin={admin} onEdit={() => open(rule)} onDelete={() => setDeleting(rule)} />
                        </li>
                    ))}
                </ul>
            ) : null}
            {editing ? <TenderRuleEditor key={editing.key} rule={editing.rule} roster={roster} places={places} onClose={() => setEditing(null)} onOpenRule={open} /> : null}
            <ConfirmDialog
                isOpen={deleting !== null}
                onOpenChange={(isOpen) => (isOpen ? undefined : setDeleting(null))}
                title={fillTemplate(copy.deleteTitle, { lane: deleting ? laneLabel(deleting.origin, deleting.destination) : "" })}
                consequence={copy.deleteBody}
                confirmLabel={copy.deleteConfirm}
                cancelLabel={copy.keep}
                destructive
                pending={remove.isPending}
                error={failure ? errorMessage(failure) : undefined}
                onConfirm={confirmDelete}
            />
        </Panel>
    );
}
