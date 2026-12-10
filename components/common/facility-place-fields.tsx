"use client";
import dynamic from "next/dynamic";
import Button from "@/components/ui/button";
import Checkbox from "@/components/ui/checkbox";
import Combobox from "@/components/ui/combobox";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import SegmentedControl from "@/components/ui/segmented-control";
import Select from "@/components/ui/select";
import { FACILITIES_COPY, FACILITY_EDITOR_COPY } from "@/lib/data/facilities/copy";
import { FACILITY, FACILITY_TYPES } from "@/lib/facilities/constants";
import { coordinatesOf, facilityFieldId } from "@/lib/facilities/view";
import { useLocationSuggestions } from "@/lib/hooks/use-location-suggestions";
import type { AddressStatus, FacilityForm } from "@/lib/types";

const FreightMap = dynamic(() => import("@/components/common/freight-map"), { ssr: false });

interface Props {
    form: FacilityForm;
    set: (next: Partial<FacilityForm>) => void;
    status: AddressStatus;
    checking: boolean;
    onCheck: () => void;
    zones: readonly string[];
}

const copy = FACILITY_EDITOR_COPY;
const TYPES = FACILITY_TYPES.map((value) => ({ value, label: FACILITIES_COPY.types[value] }));
const NOTES: Partial<Record<AddressStatus, { text: string; tone: string }>> = {
    verified: { text: copy.verified, tone: "text-signal-success" },
    unverified: { text: copy.unverified, tone: "text-signal-warning" },
    down: { text: copy.geocodeDown, tone: "text-signal-warning" },
};

export default function FacilityPlaceFields({ form, set, status, checking, onCheck, zones }: Props) {
    const suggestions = useLocationSuggestions(form.city);
    const point = coordinatesOf(form);
    const placing = status === "unverified" || status === "down" || status === "manual";
    const note = NOTES[status];
    const fix = (value: number) => value.toFixed(FACILITY.coordinateDecimals);

    const pickCity = (value: string | null) => {
        if (!value) return;
        const [city, region] = value.split(",").map((part) => part.trim());
        set({ city, region: region ?? form.region });
    };

    return (
        <div className="flex flex-col gap-3">
            <Field id={facilityFieldId("name")} label={copy.name}>
                {(control) => <Input {...control} value={form.name} onChange={(event) => set({ name: event.target.value })} />}
            </Field>
            <SegmentedControl label={copy.type} options={TYPES} value={form.facilityType} onChange={(facilityType) => set({ facilityType })} />
            <Field id={facilityFieldId("line1")} label={copy.line1}>
                {(control) => <Input {...control} value={form.line1} onChange={(event) => set({ line1: event.target.value })} />}
            </Field>
            <div className="grid gap-3 sm:grid-cols-[1fr_5rem_7rem]">
                <Field id={facilityFieldId("city")} label={copy.city} hint={copy.cityHint}>
                    {(control) => (
                        <Combobox
                            {...control}
                            options={(suggestions.data ?? []).map((place) => ({ value: place.name, label: place.name }))}
                            value={null}
                            onChange={pickCity}
                            inputValue={form.city}
                            onInputChange={(city) => set({ city })}
                            filter={false}
                            allowsCustomValue
                            loading={suggestions.isFetching}
                        />
                    )}
                </Field>
                <Field id={facilityFieldId("region")} label={copy.region}>
                    {(control) => <Input {...control} value={form.region} maxLength={FACILITY.region} onChange={(event) => set({ region: event.target.value.toUpperCase() })} />}
                </Field>
                <Field id={facilityFieldId("postalCode")} label={copy.postalCode}>
                    {(control) => <Input {...control} inputMode="numeric" value={form.postalCode} onChange={(event) => set({ postalCode: event.target.value })} />}
                </Field>
            </div>
            <div className="flex flex-wrap items-center gap-3">
                <Button tone="outline" size="sm" pending={checking} pendingLabel={copy.checking} onPress={onCheck}>
                    {copy.check}
                </Button>
                {note ? <p className={`${note.tone} text-xs text-pretty`}>{note.text}</p> : null}
            </div>
            {placing ? (
                <div className="flex flex-col gap-2">
                    <div className="border-border-dark h-48 border">
                        <FreightMap
                            label={copy.map}
                            recentreLabel={copy.recentre}
                            precision="street"
                            stops={point ? [{ position: [point.longitude, point.latitude], type: "pickup", done: false }] : undefined}
                            onPick={([longitude, latitude]) => set({ latitude: fix(latitude), longitude: fix(longitude), pinned: false })}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <Field id={facilityFieldId("latitude")} label={copy.latitude}>
                            {(control) => <Input {...control} inputMode="decimal" value={form.latitude} onChange={(event) => set({ latitude: event.target.value, pinned: false })} />}
                        </Field>
                        <Field id={facilityFieldId("longitude")} label={copy.longitude}>
                            {(control) => <Input {...control} inputMode="decimal" value={form.longitude} onChange={(event) => set({ longitude: event.target.value, pinned: false })} />}
                        </Field>
                    </div>
                    <Checkbox isSelected={form.pinned} isDisabled={!point} onChange={(pinned) => set({ pinned })}>
                        {copy.confirmPin}
                    </Checkbox>
                </div>
            ) : null}
            <Field id={facilityFieldId("timeZone")} label={copy.zone} hint={copy.zoneHint}>
                {(control) => <Select {...control} options={zones.map((zone) => ({ value: zone, label: zone }))} value={form.timeZone} onChange={(timeZone) => set({ timeZone })} />}
            </Field>
        </div>
    );
}
