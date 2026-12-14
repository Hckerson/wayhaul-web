"use client";
import Link from "next/link";
import Checkbox from "@/components/ui/checkbox";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import type { CoverageRiskItemDto } from "@/lib/contract/schemas";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { RISK_TONES, pickupWindow, timeLeft } from "@/lib/ops/coverage";
import { EXCEPTION_PARAMS } from "@/lib/ops/constants";
import { RECORD_LINK } from "@/lib/ui/constants";
import { QUIET_LINK } from "@/lib/auth/constants";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    item: CoverageRiskItemDto;
    now: number | null;
    selectable: boolean;
    selected: boolean;
    onSelect: (selected: boolean) => void;
}

const copy = OPS_DASHBOARD_COPY.coverage;

export default function OpsCoverageRow({ item, now, selectable, selected, onSelect }: Props) {
    return (
        <li className="flex items-start gap-3 px-4 py-3 text-sm">
            {selectable ? (
                <Checkbox isSelected={selected} onChange={onSelect} className="mt-0.5">
                    <span className="sr-only">{fillTemplate(copy.select, { load: item.reference })}</span>
                </Checkbox>
            ) : null}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <Link href={appRoutes.load(item.loadId)} className={RECORD_LINK}>
                        {item.reference}
                    </Link>
                    <StatusLabel label={copy.bands[item.band]} tone={RISK_TONES[item.band]} />
                    <span className="text-text-secondary text-xs">{item.shipper}</span>
                </div>
                <span className="text-text">
                    {item.origin} → {item.destination}
                </span>
                <span className="text-text-secondary text-xs">
                    {fillTemplate(copy.pickup, { window: pickupWindow(item) })}
                    {now !== null ? ` · ${fillTemplate(copy.left, { time: timeLeft(item.pickupStart, now) })}` : null}
                </span>
                <span className="text-text-muted text-xs">
                    {copy.tender[item.tenderState]}
                    {item.offersSent ? ` · ${pluralize(item.offersSent, copy.offers)}` : null}
                </span>
            </div>
            {item.exceptionId && selectable ? (
                <Link href={`${appRoutes.exceptions()}${queryString({ [EXCEPTION_PARAMS.exception]: item.exceptionId })}`} className={QUIET_LINK}>
                    {copy.claim}
                </Link>
            ) : null}
        </li>
    );
}
