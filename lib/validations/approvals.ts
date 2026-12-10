import { z } from "zod";
import {
    approvalDecisionResultDtoSchema,
    approvalDelegationDtoSchema,
    approvalDelegationEndedDtoSchema,
    approvalDelegationListDtoSchema,
    approvalLaneDtoSchema,
    approvalListDtoSchema,
    approvalRequestDtoSchema,
    createApprovalDelegationDtoSchema,
    decideApprovalDtoSchema,
} from "@/lib/contract/schemas";
import { APPROVAL_VIEWS, APPROVALS } from "@/lib/approvals/constants";
import { enveloped } from "@/lib/validations/freight";

const key = z.string().min(8).max(64);
const moment = z.string().refine((value) => !Number.isNaN(Date.parse(value)));

export const approvalListQuerySchema = z.object({
    view: z.enum(APPROVAL_VIEWS).optional(),
    type: approvalRequestDtoSchema.shape.type.optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
});

export const decideApprovalSchema = decideApprovalDtoSchema
    .extend({ reason: z.string().trim().min(APPROVALS.reasonMin).max(APPROVALS.reasonMax).optional(), idempotencyKey: key })
    .refine(({ decision, reason }) => decision === "approve" || reason !== undefined, { path: ["reason"] });

export const delegationSchema = createApprovalDelegationDtoSchema
    .extend({ from: moment, to: moment, idempotencyKey: key })
    .refine(({ from, to }) => Date.parse(to) > Date.parse(from), { path: ["to"] });

export const approvalListEnvelopeSchema = enveloped(approvalListDtoSchema);
export const approvalEnvelopeSchema = enveloped(approvalRequestDtoSchema);
export const approvalLaneEnvelopeSchema = enveloped(approvalLaneDtoSchema);
export const approvalDecisionEnvelopeSchema = enveloped(approvalDecisionResultDtoSchema);
export const delegationListEnvelopeSchema = enveloped(approvalDelegationListDtoSchema);
export const delegationEnvelopeSchema = enveloped(approvalDelegationDtoSchema);
export const delegationEndedEnvelopeSchema = enveloped(approvalDelegationEndedDtoSchema);
