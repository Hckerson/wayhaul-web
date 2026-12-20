"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import AuditExport from "@/components/common/audit-export";
import AuditLogBoard from "@/components/common/audit-log-board";
import SearchField from "@/components/ui/search-field";
import { auditHref, auditQueryOf, NO_AUDIT_FILTERS, type AuditFilterValues } from "@/lib/audit/filters";
import { AUDIT_COPY } from "@/lib/data/audit/copy";

interface Props {
    initialValues: AuditFilterValues;
    adjusted: boolean;
    staff: boolean;
    org: string | null;
}

export default function AuditWorkspace({ initialValues, adjusted, staff, org }: Props) {
    const router = useRouter();
    const [values, setValues] = useState(initialValues);
    const [pick, setPick] = useState("");

    if (staff && !org) {
        return (
            <div className="flex max-w-md flex-col gap-2">
                <p className="text-text-secondary text-sm text-pretty">{AUDIT_COPY.staffPickHint}</p>
                <SearchField label={AUDIT_COPY.staffPick} size="sm" value={pick} onChange={setPick} onSubmit={(value) => (value.trim() ? router.push(auditHref(NO_AUDIT_FILTERS, value.trim())) : undefined)} />
            </div>
        );
    }

    return (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="flex min-w-0 flex-col gap-3">
                {staff ? (
                    <p role="note" className="text-signal-warning text-xs">
                        {AUDIT_COPY.staffNote}
                    </p>
                ) : null}
                <AuditLogBoard initialValues={initialValues} adjusted={adjusted} org={org} onValues={setValues} />
            </div>
            {staff ? null : <AuditExport filters={auditQueryOf(values)} />}
        </div>
    );
}
