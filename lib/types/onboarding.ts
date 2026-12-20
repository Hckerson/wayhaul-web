import type { UseMutationResult } from "@tanstack/react-query";
import type { AttachPaymentMethodDto, PaymentMethodDto, SetupSessionDto, CreditDecisionDto, OnboardingContactDto, OnboardingStepDto, ShipperCompanyDto } from "@/lib/contract/schemas";

export type OnboardingStepId = OnboardingStepDto["id"];
export type BillingOption = "terms" | "prepay";
export type VolumeBand = ShipperCompanyDto["volumeBand"];
export type RevenueBand = "under1m" | "from1to10m" | "from10to50m" | "over50m";

export interface MockOnboardingSeed {
    saved: Partial<Record<OnboardingStepId, { by: string; hoursAgo: number }>>;
    company?: ShipperCompanyDto;
    contacts?: readonly OnboardingContactDto[];
    option?: BillingOption;
    credit?: Pick<CreditDecisionDto, "status" | "termsDays" | "limitCents" | "reason">;
    outcome?: "declined" | "unavailable";
    screening?: "review";
    rival?: { by: string; company: ShipperCompanyDto };
}

export interface CompanyForm {
    legalName: string;
    line1: string;
    city: string;
    region: string;
    postalCode: string;
    taxId: string;
    lanes: string;
    volumeBand: VolumeBand | "";
    equipment: ShipperCompanyDto["equipment"];
}

export type CompanyField = keyof CompanyForm;

export interface CreditForm {
    yearsInBusiness: string;
    annualRevenueBand: RevenueBand | "";
    bankName: string;
    consent: boolean;
}

export type CreditField = keyof CreditForm;

export interface ContactForm {
    key: string;
    name: string;
    email: string;
    phone: string;
}

export type ProcessorStatus = "verified" | "verifying" | "failed";

export interface ProcessorResult {
    status: ProcessorStatus;
    processorMethodId: string | null;
    message: string | null;
}

export interface OnboardingDraft {
    company?: Omit<CompanyForm, "taxId">;
    contacts?: ContactForm[];
    option?: BillingOption | null;
    savedAt: number;
}

export interface StepConflict {
    step: string;
    changedBy: string | null;
    changedAt: string | null;
}

export interface ProcessorSetup {
    open: UseMutationResult<SetupSessionDto, Error, void>;
    attach: UseMutationResult<PaymentMethodDto, Error, AttachPaymentMethodDto>;
}

export interface ConflictRow {
    label: string;
    theirs: string;
    mine: string;
}
