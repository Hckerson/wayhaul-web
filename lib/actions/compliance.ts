"use server";
import { routes } from "@/lib/contract/routes";
import type { MonitoringAcknowledgeInputDto, VettingDecisionInputDto, VettingSignalReviewInputDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { COMPLIANCE_ROLES } from "@/lib/compliance/constants";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { carrierIdSchema, carrierVettingEnvelopeSchema, monitoringAcknowledgeSchema, monitoringEventEnvelopeSchema, signalReviewSchema, vettingDecisionSchema } from "@/lib/validations/compliance";

const vetting = carrierVettingEnvelopeSchema;

export const refreshVettingSource = withSessionAction(async (_context, carrierId: string) => {
    const id = carrierIdSchema.safeParse(carrierId);
    return id.success ? backendMutation(routes.complianceRefreshVetting(pathSegment(id.data)), {}, vetting) : invalidInput();
}, COMPLIANCE_ROLES);

export const reviewVettingSignal = withSessionAction(async (_context, carrierId: string, signalId: string, input: VettingSignalReviewInputDto) => {
    const ids = carrierIdSchema.safeParse(carrierId).success && carrierIdSchema.safeParse(signalId).success;
    const parsed = signalReviewSchema.safeParse(input);
    return ids && parsed.success ? backendMutation(routes.complianceReviewSignal(pathSegment(carrierId), pathSegment(signalId)), parsed.data, vetting) : invalidInput();
}, COMPLIANCE_ROLES);

export const decideCarrierVetting = withSessionAction(async (_context, carrierId: string, input: VettingDecisionInputDto) => {
    const id = carrierIdSchema.safeParse(carrierId);
    const parsed = vettingDecisionSchema.safeParse(input);
    return id.success && parsed.success ? backendMutation(routes.complianceDecide(pathSegment(id.data)), parsed.data, vetting) : invalidInput();
}, COMPLIANCE_ROLES);

export const acknowledgeMonitoringEvent = withSessionAction(async (_context, eventId: string, input: MonitoringAcknowledgeInputDto) => {
    const parsed = monitoringAcknowledgeSchema.safeParse(input);
    return eventId && parsed.success ? backendMutation(routes.complianceAcknowledgeMonitoring(pathSegment(eventId)), parsed.data, monitoringEventEnvelopeSchema) : invalidInput();
}, COMPLIANCE_ROLES);
