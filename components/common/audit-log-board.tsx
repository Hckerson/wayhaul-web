"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuditEntry from "@/components/common/audit-entry";
import AuditFilters from "@/components/common/audit-filters";
import Button from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import { auditFiltered, auditHref, auditQueryOf, NO_AUDIT_FILTERS, type AuditFilterValues } from "@/lib/audit/filters";
import { rangeDays } from "@/lib/audit/view";
import { AUDIT } from "@/lib/compliance/constants";
import { AUDIT_COPY } from "@/lib/data/audit/copy";
import { useOrgAuditLog } from "@/lib/hooks/use-audit";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    initialValues: AuditFilterValues;
    adjusted: boolean;
    org: string | null;
    onValues: (values: AuditFilterValues) => void;
}

const copy = AUDIT_COPY.list;
const retention = fillTemplate(copy.retention, { years: String(AUDIT.retentionYears) });

export default function AuditLogBoard({ initialValues, adjusted, org, onValues }: Props) {
    const router = useRouter();
    const [values, setValues] = useState(initialValues);
    const query = useOrgAuditLog(auditQueryOf(values), org ?? undefined);
    const entries = query.data?.pages.flatMap((page) => page.items) ?? [];
    const actors = [...new Map(entries.map((entry) => [entry.actor.id, { value: entry.actor.id, label: entry.actor.name }])).values()];
    const targetTypes = [...new Set([...entries.map((entry) => entry.target.type), ...(values.targetType ? [values.targetType] : [])])].sort();
    const failure = failureFrom(query.error);
    const outside = failure?.errorClass === "validation";

    const apply = (next: AuditFilterValues) => {
        setValues(next);
        onValues(next);
        router.replace(auditHref(next, org), { scroll: false });
    };

    const empty = auditFiltered(values) ? (
        <div className="flex flex-col items-start gap-2">
            <p className="text-text-secondary text-sm">{`${copy.emptyFiltered} ${retention}`}</p>
            <Button tone="ghost" size="sm" onPress={() => apply(NO_AUDIT_FILTERS)}>
                {copy.clear}
            </Button>
        </div>
    ) : (
        <p className="text-text-secondary text-sm">{`${copy.emptyNone} ${retention}`}</p>
    );

    return (
        <section aria-label={copy.label} className="flex flex-col gap-3">
            {adjusted ? (
                <p role="status" className="text-signal-warning text-xs">
                    {copy.adjusted}
                </p>
            ) : null}
            <AuditFilters key={values.targetId ?? ""} values={values} actors={actors} targetTypes={targetTypes} onChange={apply} />
            {rangeDays(values.from, values.to) > AUDIT.longRangeDays ? <p className="text-text-muted text-xs">{fillTemplate(copy.longRange, { days: String(AUDIT.longRangeDays) })}</p> : null}
            <p role="status" className="text-text-muted text-xs">
                {query.data ? pluralize(entries.length, copy.count) : ""}
            </p>
            {query.isPending ? <Skeleton lines={4} /> : null}
            {failure && !query.data ? (
                <div role="alert" className="flex flex-col items-start gap-2">
                    <p className="text-error text-sm">{outside ? `${retention} ${copy.splitRange}` : `${copy.failed} ${errorMessage(failure)}`}</p>
                    {outside ? null : (
                        <Button tone="ghost" size="sm" onPress={() => void query.refetch()}>
                            {copy.retry}
                        </Button>
                    )}
                </div>
            ) : null}
            {query.data && entries.length === 0 ? empty : null}
            {entries.length > 0 ? (
                <ol aria-label={copy.label} className="border-border flex flex-col border-t">
                    {entries.map((entry) => (
                        <AuditEntry key={entry.id} entry={entry} />
                    ))}
                </ol>
            ) : null}
            {query.hasNextPage ? (
                <Button tone="outline" size="sm" className="self-start" pending={query.isFetchingNextPage} onPress={() => void query.fetchNextPage()}>
                    {copy.older}
                </Button>
            ) : null}
        </section>
    );
}
