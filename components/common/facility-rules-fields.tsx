"use client";
import AreaField from "@/components/common/area-field";
import Checkbox from "@/components/ui/checkbox";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import SegmentedControl from "@/components/ui/segmented-control";
import { FACILITY_EDITOR_COPY } from "@/lib/data/facilities/copy";
import { FACILITY } from "@/lib/facilities/constants";
import { facilityFieldId } from "@/lib/facilities/view";
import type { FacilityForm } from "@/lib/types";

interface Props {
    form: FacilityForm;
    set: (next: Partial<FacilityForm>) => void;
}

const copy = FACILITY_EDITOR_COPY;
const MODES = (["appointment", "firstCome"] as const).map((value) => ({ value, label: copy.modes[value] }));

export default function FacilityRulesFields({ form, set }: Props) {
    return (
        <div className="flex flex-col gap-3">
            <SegmentedControl label={copy.mode} options={MODES} value={form.mode} onChange={(mode) => set({ mode })} />
            {form.mode === "appointment" ? (
                <Field id={facilityFieldId("leadHours")} label={copy.leadHours}>
                    {(control) => <Input {...control} inputMode="numeric" value={form.leadHours} onChange={(event) => set({ leadHours: event.target.value })} className="w-28" />}
                </Field>
            ) : null}
            <div className="flex flex-col gap-1.5">
                <Checkbox isSelected={form.lumper} onChange={(lumper) => set({ lumper })}>
                    {copy.lumper}
                </Checkbox>
                <Checkbox isSelected={form.driverAssist} onChange={(driverAssist) => set({ driverAssist })}>
                    {copy.driverAssist}
                </Checkbox>
            </div>
            <AreaField
                id={facilityFieldId("instructions")}
                label={copy.instructions}
                value={form.instructions}
                maxLength={FACILITY.instructions}
                onChange={(event) => set({ instructions: event.target.value })}
                aside={<span className="text-text-muted text-xs">{copy.instructionsHint}</span>}
            />
        </div>
    );
}
