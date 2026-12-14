"use client";
import VettingSafety from "@/components/common/vetting-safety";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import { mismatchText, vettingDay, vettingTime } from "@/lib/compliance/view";
import type { CarrierVettingDto } from "@/lib/contract/schemas";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { useVettingDecision } from "@/lib/hooks/use-compliance";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    vetting: CarrierVettingDto;
}

const copy = VETTING_COPY.authority;

export default function VettingAuthority({ vetting }: Props) {
    const { refresh } = useVettingDecision(vetting.carrier.id);
    const { record, mismatches, history, fetchedAt, stale, source, safety } = vetting.authority;
    const facts = record
        ? [
              { label: copy.legalName, value: record.legalName },
              { label: copy.address, value: `${record.address.line1}, ${record.address.city}, ${record.address.region} ${record.address.postalCode}` },
              { label: copy.authorityType, value: copy.types[record.authorityType] },
              { label: copy.status, value: record.inactiveReason ? `${copy.authorityStatus[record.status]}: ${record.inactiveReason}` : copy.authorityStatus[record.status] },
              { label: copy.registered, value: vettingDay(record.registeredAt) },
          ]
        : [];
    const outcome = refresh.isPending ? copy.refreshing : refresh.isError ? copy.refreshFailed : refresh.isSuccess ? copy.refreshed : "";

    return (
        <Panel
            label={copy.label}
            aside={
                <Button tone="quiet" size="sm" pending={refresh.isPending} onPress={() => refresh.mutate()}>
                    {copy.refresh}
                </Button>
            }
        >
            <p className={source === "unavailable" || stale ? "text-signal-warning text-xs" : "text-text-muted text-xs"}>
                {fillTemplate(source === "unavailable" ? copy.stale : copy.fetched, { date: vettingTime(fetchedAt) })}
            </p>
            <p aria-live="polite" className={refresh.isError ? "text-error text-xs empty:hidden" : "text-text-secondary text-xs empty:hidden"}>
                {outcome}
            </p>
            {record ? (
                <dl className="grid gap-x-4 gap-y-2 text-xs sm:grid-cols-[10rem_minmax(0,1fr)]">
                    {facts.map(({ label, value }) => (
                        <div key={label} className="contents">
                            <dt className="text-text-muted">{label}</dt>
                            <dd className="text-text">{value}</dd>
                        </div>
                    ))}
                </dl>
            ) : (
                <p className="text-text-secondary text-xs">{copy.noRecord}</p>
            )}
            {mismatches.length ? (
                <ul className="border-error flex flex-col gap-1 border-l-2 pl-3 text-xs">
                    {mismatches.map((mismatch) => (
                        <li key={mismatch.field} className="text-text">
                            {mismatchText(mismatch)}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-text-secondary text-xs">{copy.matches}</p>
            )}
            <VettingSafety safety={safety} />
            <div className="flex flex-col gap-1">
                <h3 className="haulr-label text-text-muted">{copy.history}</h3>
                <ol className="flex flex-col gap-1 text-xs">
                    {history.map((entry) => (
                        <li key={`${entry.event}-${entry.at}`} className="text-text-secondary">
                            {`${vettingDay(entry.at)} · ${entry.event}`}
                        </li>
                    ))}
                </ol>
            </div>
        </Panel>
    );
}
