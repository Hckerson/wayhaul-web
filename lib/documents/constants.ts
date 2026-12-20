import { TIME_MS } from "@/lib/constants";
import type { CompanyDocumentRequirementDto, OrgDocumentDto } from "@/lib/contract/schemas";
import type { AccountSide, RoleKey } from "@/lib/types";

export const DOCUMENTS = {
    pageSize: 50,
    bulkInstant: 100,
    bulkMax: 1000,
    refreshMs: 60 * TIME_MS.second,
    dayFormat: "MMM d, yyyy",
} as const;

export const COMPANY_DOCUMENTS = {
    reminderDays: [30, 14, 3],
    minimums: { liabilityCents: 100_000_000, cargoCents: 10_000_000, currency: "USD" },
    reviewSeconds: 6,
} as const;

export const VAULT_ROLES = ["shipper.member", "shipper.admin", "shipper.finance", "shipper.approver", "carrier.dispatcher", "carrier.admin"] as const satisfies readonly RoleKey[];

export const W9_ROLES = ["shipper.admin", "shipper.finance", "carrier.admin", "internal.compliance"] as const satisfies readonly RoleKey[];

export const COMPANY_UPLOAD_ROLES = ["shipper.admin", "carrier.admin"] as const satisfies readonly RoleKey[];

export const COMPANY_TYPES = {
    carrier: ["insuranceCertificate", "w9", "carrierAgreement"],
    shipper: ["w9"],
} as const satisfies Record<AccountSide, readonly CompanyDocumentRequirementDto["type"][]>;

export const EXPIRING_TYPES: readonly CompanyDocumentRequirementDto["type"][] = ["insuranceCertificate"];

export const VAULT_TYPES = ["bol", "pod", "rateConfirmation", "lumperReceipt", "damagePhoto", "invoice", "insuranceCertificate", "w9", "carrierAgreement"] as const satisfies readonly OrgDocumentDto["type"][];

export const isCompanyType = (type: OrgDocumentDto["type"]): type is CompanyDocumentRequirementDto["type"] => COMPANY_TYPES.carrier.some((entry) => entry === type);

export const PREVIEW_ZOOM = { min: 1, max: 3, step: 0.5 } as const;

export const PREVIEWABLE_TYPES = ["application/pdf", "image/jpeg", "image/png"] as const;
