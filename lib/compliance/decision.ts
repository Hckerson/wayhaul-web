import { REASONS_BY_DECISION } from "@/lib/compliance/constants";
import type { CarrierVettingDto, VettingDecisionInputDto } from "@/lib/contract/schemas";
import { DECISION_COPY } from "@/lib/data/compliance/decision-copy";
import type { VettingDecisionForm } from "@/lib/types";

export type DecisionField = keyof typeof DECISION_COPY.problems;
export type DecisionProblems = Partial<Record<DecisionField, string>>;

export const EMPTY_DECISION: VettingDecisionForm = { decision: null, reasonCode: null, note: "", requested: [], conditionalReason: "" };

export const needsConditional = (form: VettingDecisionForm, vetting: CarrierVettingDto) => form.decision === "approve" && vetting.authority.safety.rating === "Conditional";

export const decisionInputOf = (form: VettingDecisionForm, vetting: CarrierVettingDto): { input: VettingDecisionInputDto | null; problems: DecisionProblems } => {
    const { decision, reasonCode, note, requested, conditionalReason } = form;
    const conditional = needsConditional(form, vetting);
    const problems: DecisionProblems = {
        ...(decision ? {} : { decision: DECISION_COPY.problems.decision }),
        ...(decision && reasonCode && REASONS_BY_DECISION[decision].includes(reasonCode) ? {} : { reasonCode: DECISION_COPY.problems.reasonCode }),
        ...(note.trim() ? {} : { note: DECISION_COPY.problems.note }),
        ...(decision === "requestInfo" && requested.length === 0 ? { requested: DECISION_COPY.problems.requested } : {}),
        ...(conditional && !conditionalReason.trim() ? { conditionalReason: DECISION_COPY.problems.conditionalReason } : {}),
    };
    if (!decision || !reasonCode || Object.keys(problems).length) return { input: null, problems };
    return {
        input: {
            version: vetting.version,
            decision,
            reasonCode,
            note: note.trim(),
            requested: decision === "requestInfo" ? requested : [],
            conditionalReason: conditional ? conditionalReason.trim() : null,
        },
        problems,
    };
};
