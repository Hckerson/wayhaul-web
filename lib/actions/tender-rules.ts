"use server";
import { routes } from "@/lib/contract/routes";
import type { TenderRuleCreateDto, TenderRuleUpdateDto, TenderRuleVersionDto } from "@/lib/contract/schemas";
import { invalidInput } from "@/lib/utils/action-result";
import { backendMutation, pathSegment } from "@/lib/utils/backend-mutation";
import { withSessionAction } from "@/lib/utils/with-action";
import { tenderRuleCreateSchema, tenderRuleDeletedEnvelopeSchema, tenderRuleEnvelopeSchema, tenderRuleUpdateSchema, tenderRuleVersionSchema } from "@/lib/validations/tenders";

export const createTenderRule = withSessionAction(async (_context, input: TenderRuleCreateDto) => {
    const parsed = tenderRuleCreateSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.tenderRulesCreate(), parsed.data, tenderRuleEnvelopeSchema) : invalidInput();
});

export const updateTenderRule = withSessionAction(async (_context, ruleId: string, input: TenderRuleUpdateDto) => {
    const parsed = tenderRuleUpdateSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.tenderRulesUpdate(pathSegment(ruleId)), parsed.data, tenderRuleEnvelopeSchema) : invalidInput();
});

export const deleteTenderRule = withSessionAction(async (_context, ruleId: string, input: TenderRuleVersionDto) => {
    const parsed = tenderRuleVersionSchema.safeParse(input);
    return parsed.success ? backendMutation(routes.tenderRulesDelete(pathSegment(ruleId)), parsed.data, tenderRuleDeletedEnvelopeSchema) : invalidInput();
});
