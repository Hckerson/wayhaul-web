import Link from "next/link";
import { appRoutes } from "@/lib/app-routes";
import type { ExceptionCountDto } from "@/lib/contract/schemas";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { EXCEPTION_SEVERITIES } from "@/lib/enums/exception-severity";
import { EXCEPTION_TYPES } from "@/lib/enums/exception-type";
import { exceptionSearch, NO_EXCEPTION_FILTERS } from "@/lib/ops/exceptions";
import { RECORD_LINK } from "@/lib/ui/constants";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    counts: readonly ExceptionCountDto[];
    linked: boolean;
}

const copy = OPS_DASHBOARD_COPY.volume;
const SEVERITIES = [...EXCEPTION_SEVERITIES].reverse();

export default function OpsExceptionCounts({ counts, linked }: Props) {
    const countOf = (type: ExceptionCountDto["type"], severity: ExceptionCountDto["severity"] | null) =>
        counts.filter((entry) => entry.type === type && (severity === null || entry.severity === severity)).reduce((sum, entry) => sum + entry.count, 0);
    const types = EXCEPTION_TYPES.filter((type) => countOf(type, null) > 0);

    return (
        <table className="w-full text-sm">
            <caption className="sr-only">{copy.label}</caption>
            <thead>
                <tr className="text-text-muted border-border border-b text-left text-xs">
                    <th scope="col" className="py-1.5 font-normal">
                        {copy.type}
                    </th>
                    {SEVERITIES.map((severity) => (
                        <th key={severity} scope="col" className="py-1.5 text-right font-normal">
                            {EXCEPTION_COPY.severities[severity].label}
                        </th>
                    ))}
                    <th scope="col" className="py-1.5 text-right font-normal">
                        {copy.total}
                    </th>
                </tr>
            </thead>
            <tbody className="divide-border divide-y">
                {types.map((type) => (
                    <tr key={type}>
                        <th scope="row" className="text-text py-1.5 text-left font-normal">
                            {EXCEPTION_COPY.types[type]}
                        </th>
                        {SEVERITIES.map((severity) => {
                            const count = countOf(type, severity);
                            const label = fillTemplate(copy.cell, { count: String(count), severity: EXCEPTION_COPY.severities[severity].label.toLowerCase(), type: EXCEPTION_COPY.types[type] });
                            return (
                                <td key={severity} className="py-1.5 text-right font-mono tabular-nums">
                                    {count && linked ? (
                                        <Link href={`${appRoutes.exceptions()}${exceptionSearch({ ...NO_EXCEPTION_FILTERS, type, severity }, null)}`} aria-label={label} className={RECORD_LINK}>
                                            {count}
                                        </Link>
                                    ) : (
                                        <span className={count ? "text-text" : "text-text-muted"}>{count}</span>
                                    )}
                                </td>
                            );
                        })}
                        <td className="text-text py-1.5 text-right font-mono tabular-nums">{countOf(type, null)}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
}
