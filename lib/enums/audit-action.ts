import { auditEntryDtoSchema } from "@/lib/contract/schemas";

export const AUDIT_ACTIONS = auditEntryDtoSchema.shape.action.options;
