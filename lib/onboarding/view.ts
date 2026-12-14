import { nanoid } from "nanoid";
import type { OnboardingContactDto, ShipperCompanyDto, ShipperCompanyInputDto, ShipperOnboardingDto } from "@/lib/contract/schemas";
import { BILLING_COPY, COMPANY_COPY, CREDIT_COPY } from "@/lib/data/onboarding/step-copy";
import { ONBOARDING, ONBOARDING_STEPS } from "@/lib/onboarding/constants";
import { markIn, stateIn } from "@/lib/onboarding/steps";
import type { CompanyField, CompanyForm, ContactForm, CreditField, CreditForm, FormProblem, OnboardingStepId } from "@/lib/types";
import { companyInputSchema, creditInputSchema, onboardingContactSchema } from "@/lib/validations/onboarding";

export const stepFieldId = (step: string, field: string) => `onboarding-${step}-${field}`;

export const isStep = (value: string | null): value is OnboardingStepId => ONBOARDING_STEPS.some((step) => step === value);

export const markOf = (data: ShipperOnboardingDto, step: OnboardingStepId) => markIn(data, step);

export const stepState = (data: ShipperOnboardingDto, step: OnboardingStepId, current: OnboardingStepId) => stateIn(ONBOARDING_STEPS, data, step, current);

export const companyForm = (company: ShipperCompanyDto | null): CompanyForm => ({
    legalName: company?.legalName ?? "",
    line1: company?.address.line1 ?? "",
    city: company?.address.city ?? "",
    region: company?.address.region ?? "",
    postalCode: company?.address.postalCode ?? "",
    taxId: "",
    lanes: company?.lanes.join("\n") ?? "",
    volumeBand: company?.volumeBand ?? "",
    equipment: company?.equipment ?? [],
});

const laneList = (lanes: string) =>
    lanes
        .split("\n")
        .map((lane) => lane.trim())
        .filter(Boolean);

const COMPANY_PATHS: Record<string, CompanyField> = {
    legalName: "legalName",
    "address.line1": "line1",
    "address.city": "city",
    "address.region": "region",
    "address.postalCode": "postalCode",
    taxId: "taxId",
    lanes: "lanes",
    volumeBand: "volumeBand",
    equipment: "equipment",
};

export const companyInput = (form: CompanyForm, version: number) => {
    const input = {
        version,
        legalName: form.legalName,
        address: {
            line1: form.line1,
            city: form.city,
            region: form.region.toUpperCase(),
            postalCode: form.postalCode,
        },
        taxId: form.taxId,
        lanes: laneList(form.lanes),
        volumeBand: form.volumeBand,
        equipment: form.equipment,
    };
    const parsed = companyInputSchema.safeParse(input);
    if (parsed.success)
        return {
            input: parsed.data satisfies ShipperCompanyInputDto,
            problems: [],
        };
    const fields = new Set(parsed.error.issues.map(({ path }) => COMPANY_PATHS[path.slice(0, 2).join(".")] ?? COMPANY_PATHS[String(path[0])]).filter((field) => field !== undefined));
    const problems: FormProblem<CompanyField>[] = [...fields].map((field) => ({
        field,
        message: COMPANY_COPY.problems[field],
    }));
    return { input: null, problems };
};

export const blankContact = (): ContactForm => ({
    key: nanoid(),
    name: "",
    email: "",
    phone: "",
});

export const contactForms = (contacts: readonly OnboardingContactDto[]): ContactForm[] =>
    contacts.length
        ? contacts.map((contact) => ({
              key: nanoid(),
              name: contact.name,
              email: contact.email,
              phone: contact.phone ?? "",
          }))
        : [blankContact()];

export const contactInputs = (contacts: readonly ContactForm[]) => {
    const inputs = contacts.map(({ name, email, phone }) => ({
        name,
        email,
        phone: phone.trim() || null,
    }));
    const valid = inputs.length > 0 && inputs.length <= ONBOARDING.maxContacts && inputs.every((input) => onboardingContactSchema.safeParse(input).success);
    return valid ? inputs : null;
};

const CREDIT_FIELDS: readonly CreditField[] = ["yearsInBusiness", "annualRevenueBand", "bankName", "consent"];

export const BLANK_CREDIT: CreditForm = {
    yearsInBusiness: "",
    annualRevenueBand: "",
    bankName: "",
    consent: false,
};

export const creditInput = (form: CreditForm, version: number) => {
    const years = form.yearsInBusiness.trim() === "" ? Number.NaN : Number(form.yearsInBusiness);
    const parsed = creditInputSchema.safeParse({
        version,
        yearsInBusiness: years,
        annualRevenueBand: form.annualRevenueBand,
        bankName: form.bankName,
        consent: form.consent,
    });
    if (parsed.success) return { input: parsed.data, problems: [] };
    const fields = new Set(parsed.error.issues.map(({ path }) => String(path[0])));
    const problems: FormProblem<CreditField>[] = CREDIT_FIELDS.filter((field) => fields.has(field)).map((field) => ({ field, message: CREDIT_COPY.problems[field] }));
    return { input: null, problems };
};

export const contactProblem = {
    field: "contacts",
    message: BILLING_COPY.problems.contacts,
} as const;
