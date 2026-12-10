"use client";
import { nanoid } from "nanoid";
import { Add, Close } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import IconButton from "@/components/ui/icon-button";
import Input from "@/components/ui/input";
import { FACILITIES_COPY, FACILITY_EDITOR_COPY } from "@/lib/data/facilities/copy";
import { FACILITY } from "@/lib/facilities/constants";
import { facilityFieldId } from "@/lib/facilities/view";
import type { FacilityForm } from "@/lib/types";

interface Props {
    hours: FacilityForm["hours"];
    onChange: (hours: FacilityForm["hours"]) => void;
}

const copy = FACILITY_EDITOR_COPY;
const DEFAULT_RANGE = { opens: "08:00", closes: "17:00" };

export default function FacilityHoursEditor({ hours, onChange }: Props) {
    const update = (index: number, ranges: FacilityForm["hours"][number]["ranges"]) => onChange(hours.map((day, at) => (at === index ? { ...day, ranges } : day)));

    return (
        <ul className="divide-border border-border flex flex-col divide-y border-y">
            {hours.map(({ day, ranges }, index) => {
                const label = FACILITIES_COPY.days[day];
                return (
                    <li key={day} className="grid grid-cols-[3rem_1fr] items-start gap-3 py-2">
                        <span className="text-text pt-1.5 text-sm">{label}</span>
                        <div className="flex flex-col gap-1.5">
                            {ranges.length === 0 ? <span className="text-text-muted pt-1.5 text-xs">{copy.closed}</span> : null}
                            {ranges.map((range, at) => (
                                <div key={range.key} className="flex flex-wrap items-center gap-2">
                                    <Input
                                        id={at === 0 ? facilityFieldId(`hours-${day}`) : undefined}
                                        type="time"
                                        size="sm"
                                        aria-label={`${label} ${copy.opens}`}
                                        value={range.opens}
                                        onChange={(event) => update(index, ranges.map((item) => (item.key === range.key ? { ...item, opens: event.target.value } : item)))}
                                        className="w-28"
                                    />
                                    <span className="text-text-muted text-xs">–</span>
                                    <Input
                                        type="time"
                                        size="sm"
                                        aria-label={`${label} ${copy.closes}`}
                                        value={range.closes}
                                        onChange={(event) => update(index, ranges.map((item) => (item.key === range.key ? { ...item, closes: event.target.value } : item)))}
                                        className="w-28"
                                    />
                                    <IconButton label={`${label}: ${copy.removeRange}`} icon={Close} tone="ghost" size="sm" onPress={() => update(index, ranges.filter((item) => item.key !== range.key))} />
                                </div>
                            ))}
                            {ranges.length < FACILITY.rangesPerDay ? (
                                <Button tone="link" size="inline" icon={Add} className="self-start" onPress={() => update(index, [...ranges, { ...DEFAULT_RANGE, key: nanoid(6) }])}>
                                    {copy.addRange}
                                </Button>
                            ) : null}
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
