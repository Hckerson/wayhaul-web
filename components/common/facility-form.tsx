"use client";
import { useState } from "react";
import ErrorSummary from "@/components/common/error-summary";
import FacilityContactsEditor from "@/components/common/facility-contacts-editor";
import FacilityHoursEditor from "@/components/common/facility-hours-editor";
import FacilityLifecycle from "@/components/common/facility-lifecycle";
import FacilityPlaceFields from "@/components/common/facility-place-fields";
import FacilityRulesFields from "@/components/common/facility-rules-fields";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import type { FacilityDto } from "@/lib/contract/schemas";
import { FACILITIES_COPY, FACILITY_EDITOR_COPY } from "@/lib/data/facilities/copy";
import { FACILITY } from "@/lib/facilities/constants";
import { blankForm, facilityFieldId, facilityProblems, formOf, inputOf, usZones } from "@/lib/facilities/view";
import { useAddressCheck, useFacilityActions } from "@/lib/hooks/use-facilities";
import { useFormProblems } from "@/lib/hooks/use-form-problems";
import type { AddressStatus, FacilityForm as Form } from "@/lib/types";
import { errorMessage, failureFrom, staleText } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    facility: FacilityDto | null;
    onClose: () => void;
    onRefresh: () => Promise<number | null>;
}

const copy = FACILITY_EDITOR_COPY;
const ADDRESS: readonly (keyof Form)[] = ["line1", "city", "region", "postalCode"];

export default function FacilityForm({ facility, onClose, onRefresh }: Props) {
    const [zones] = useState(usZones);
    const [form, setForm] = useState<Form>(() => (facility ? formOf(facility) : blankForm(FACILITY.defaultZone)));
    const [status, setStatus] = useState<AddressStatus>(facility ? (facility.geocode === "manual" ? "manual" : "verified") : "idle");
    const [version, setVersion] = useState(facility?.version ?? 0);
    const [notice, setNotice] = useState<string | null>(null);
    const problems = useFormProblems<string>();
    const check = useAddressCheck();
    const { save } = useFacilityActions();
    const announce = useAnnounce();
    const moved = facility === null || ADDRESS.some((key) => form[key] !== formOf(facility)[key]);

    const set = (next: Partial<Form>) => {
        setForm((current) => ({ ...current, ...next }));
        if (status === "verified" && ADDRESS.some((key) => key in next)) setStatus("idle");
    };

    const onCheck = () =>
        check.mutate(
            { line1: form.line1, city: form.city, region: form.region, postalCode: form.postalCode || undefined },
            {
                onSuccess: (result) => {
                    if (!result.verified || result.latitude === null || result.longitude === null) return setStatus("unverified");
                    const fix = (value: number) => value.toFixed(FACILITY.coordinateDecimals);
                    setForm((current) => ({ ...current, latitude: fix(result.latitude ?? 0), longitude: fix(result.longitude ?? 0), timeZone: result.timeZone ?? current.timeZone, pinned: false }));
                    setStatus("verified");
                },
                onError: (error) => setStatus(failureFrom(error)?.errorClass === "unavailable" ? "down" : "unverified"),
            },
        );

    const submit = async () => {
        const pinMissing = moved && status !== "verified" && !form.pinned;
        const found = [...facilityProblems(form, zones), ...(pinMissing ? [{ field: facilityFieldId("line1"), message: copy.pinNeeded }] : [])];
        if (found.length > 0) return problems.fail(found);
        problems.reset();
        setNotice(null);
        try {
            const saved = await save.mutateAsync({ facilityId: facility?.id ?? null, version, input: inputOf(form, form.pinned && status !== "verified") });
            announce({ message: fillTemplate(FACILITIES_COPY.saved, { name: saved.name }) });
            onClose();
        } catch (error) {
            const failure = failureFrom(error);
            if (!failure) return;
            if (failure.errorClass === "precondition") {
                const latest = await onRefresh();
                if (latest !== null) setVersion(latest);
                return setNotice(staleText(failure, errorMessage(failure), copy.stale));
            }
            if (failure.errorClass === "validation" && moved && status !== "verified") setStatus("unverified");
            setNotice(failure.errorClass === "unavailable" ? copy.geocodeDown : errorMessage(failure));
        }
    };

    const section = (title: string) => <h3 className="haulr-label text-text-muted border-border border-t pt-4">{title}</h3>;

    return (
        <div className="flex flex-col gap-4 p-4">
            <ErrorSummary problems={problems.problems} attempt={problems.attempt} heading={copy.errorsHeading} count={pluralize(problems.problems.length, copy.errorsCount)} fieldId={(field) => field} />
            {notice ? <p className="border-signal-warning-edge bg-signal-warning-wash text-text border px-3 py-2 text-xs text-pretty">{notice}</p> : null}
            {facility && facility.activeLoads > 0 ? <p className="text-text-secondary text-xs">{pluralize(facility.activeLoads, copy.activeLoads)}</p> : null}
            <FacilityPlaceFields form={form} set={set} status={status} checking={check.isPending} onCheck={onCheck} zones={zones} />
            {section(copy.sections.hours)}
            <FacilityHoursEditor hours={form.hours} onChange={(hours) => set({ hours })} />
            {section(copy.sections.rules)}
            <FacilityRulesFields form={form} set={set} />
            {section(copy.sections.contacts)}
            <FacilityContactsEditor contacts={form.contacts} onChange={(contacts) => set({ contacts })} />
            <div className="border-border bg-background sticky bottom-0 -mx-4 -mb-4 flex flex-wrap items-center justify-between gap-2 border-t px-4 py-3">
                {facility ? <FacilityLifecycle facility={facility} onDone={onClose} /> : <span aria-hidden />}
                <div className="flex gap-2">
                    <Button tone="ghost" size="sm" onPress={onClose}>
                        {copy.cancel}
                    </Button>
                    <Button size="sm" pending={save.isPending} pendingLabel={copy.saving} onPress={() => void submit()}>
                        {copy.save}
                    </Button>
                </div>
            </div>
        </div>
    );
}
