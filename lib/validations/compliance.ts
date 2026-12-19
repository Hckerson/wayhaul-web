import { z } from "zod";
import {
    auditEntryDtoSchema,
    auditLogPageDtoSchema,
    carrierVettingDtoSchema,
    exportJobListDtoSchema,
    monitoringAcknowledgeInputDtoSchema,
    monitoringEventDtoSchema,
    monitoringPageDtoSchema,
    vettingDecisionInputDtoSchema,
    vettingQueuePageDtoSchema,
    vettingSignalReviewInputDtoSchema,
} from "@/lib/contract/schemas";
import { AUDIT, COMPLIANCE_DASHBOARD, REASONS_BY_DECISION, VETTING } from "@/lib/compliance/constants";
import { enveloped } from "@/lib/validations/freight";

const note = (max: number) => z.string().trim().min(1).max(max);
const id = z.string().trim().min(1).max(64);

export const auditQuerySchema = z.object({
    scope: z.enum(["platform", "organisation", "carrier", "user", "load"]),
    scopeId: id.optional(),
    actor: id.optional(),
    action: auditEntryDtoSchema.shape.action.optional(),
    actorType: auditEntryDtoSchema.shape.actorType.optional(),
    targetType: id.optional(),
    targetId: id.optional(),
    from: z.iso.datetime().optional(),
    to: z.iso.datetime().optional(),
    cursor: id.optional(),
    limit: z.coerce.number().int().min(1).max(AUDIT.maxPageSize).optional(),
});

export const vettingDecisionSchema = vettingDecisionInputDtoSchema
    .extend({ note: note(VETTING.noteMax), conditionalReason: note(VETTING.noteMax).nullable() })
    .refine(({ decision, reasonCode }) => REASONS_BY_DECISION[decision].includes(reasonCode), { path: ["reasonCode"] })
    .refine(({ decision, requested }) => decision !== "requestInfo" || requested.length > 0, { path: ["requested"] });

export const signalReviewSchema = vettingSignalReviewInputDtoSchema.extend({ note: note(VETTING.signalNoteMax) });
export const carrierIdSchema = id;

export const carrierVettingEnvelopeSchema = enveloped(carrierVettingDtoSchema);
export const auditLogEnvelopeSchema = enveloped(auditLogPageDtoSchema);

const page = { cursor: z.string().trim().min(1).max(128).optional(), limit: z.coerce.number().int().min(1).max(COMPLIANCE_DASHBOARD.maxPageSize).optional() };
export const queueQuerySchema = z.object({ status: z.enum(["open", "PendingReview", "InfoRequested", "Suspended"]).optional(), ...page });
export const monitoringQuerySchema = z.object({ acknowledged: z.enum(["true", "false"]).optional(), ...page });
export const monitoringAcknowledgeSchema = monitoringAcknowledgeInputDtoSchema.extend({ note: note(COMPLIANCE_DASHBOARD.noteMax) });

export const vettingQueueEnvelopeSchema = enveloped(vettingQueuePageDtoSchema);
export const monitoringPageEnvelopeSchema = enveloped(monitoringPageDtoSchema);
export const monitoringEventEnvelopeSchema = enveloped(monitoringEventDtoSchema);

export const exportJobListEnvelopeSchema = enveloped(exportJobListDtoSchema);
