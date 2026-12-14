import { nanoid } from "nanoid";
import { CARRIER_STEPS } from "@/lib/carrier-onboarding/constants";
import type { CarrierCompanyDto, CarrierOnboardingDto } from "@/lib/contract/schemas";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";
import type { CarrierFlow } from "@/lib/hooks/use-carrier-flow";
import { markIn, positionOf } from "@/lib/onboarding/steps";
import type { CarrierCompanyField, CarrierCompanyForm, CarrierStepId, FormProblem } from "@/lib/types";
import { carrierCompanyInputSchema } from "@/lib/validations/carrier-onboarding";

export const frameOf = (flow: CarrierFlow, data: CarrierOnboardingDto, step: CarrierStepId) => ({
    mark: markIn(data, step),
    title: CARRIER_COPY.steps[step],
    position: positionOf(CARRIER_COPY.stepOf, CARRIER_STEPS, step),
    focusKey: flow.focusKey,
    readOnly: data.readOnly,
    onBack: step === "authority" ? undefined : flow.back,
});

export const companyFormOf = (company: CarrierCompanyDto | null): CarrierCompanyForm => ({
    contacts: (company?.contacts.length ? company.contacts : [{ name: "", email: "", phone: null }]).map((contact) => ({ key: nanoid(), name: contact.name, email: contact.email, phone: contact.phone ?? "" })),
    fleetSize: company ? String(company.fleetSize) : "",
    equipment: company?.equipment ?? [],
    lanes: company?.lanes ?? [],
    regions: company?.regions ?? [],
});

const FIELDS: readonly CarrierCompanyField[] = ["contacts", "fleetSize", "equipment", "lanes", "regions"];

export const companyInputOf = (form: CarrierCompanyForm, version: number) => {
    const fleet = form.fleetSize.trim() === "" ? Number.NaN : Number(form.fleetSize);
    const contacts = form.contacts.map(({ name, email, phone }) => ({ name, email, phone: phone.trim() || null }));
    const parsed = carrierCompanyInputSchema.safeParse({ version, contacts, fleetSize: fleet, equipment: form.equipment, lanes: form.lanes, regions: form.regions });
    if (parsed.success) return { input: parsed.data, problems: [] };
    const failed = new Set(parsed.error.issues.map(({ path }) => String(path[0])));
    const problems: FormProblem<CarrierCompanyField>[] = FIELDS.filter((field) => failed.has(field)).map((field) => ({ field, message: CARRIER_COPY.company.problems[field] }));
    return { input: null, problems };
};

export const carrierFieldId = (step: string, field: string) => `carrier-${step}-${field}`;
