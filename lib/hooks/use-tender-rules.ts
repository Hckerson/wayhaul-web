import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createTenderRule, deleteTenderRule, updateTenderRule } from "@/lib/actions/tender-rules";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { TenderRuleCreateDto, TenderRuleUpdateDto } from "@/lib/contract/schemas";
import { tenderKeys } from "@/lib/hooks/use-preferred-carriers";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { tenderRulesEnvelopeSchema } from "@/lib/validations/tenders";

type RuleSave = { ruleId: null; input: TenderRuleCreateDto } | { ruleId: string; input: TenderRuleUpdateDto };

export const useTenderRules = (enabled = true) =>
    useQuery({
        queryKey: tenderKeys.rules(),
        queryFn: async ({ signal }) => tenderRulesEnvelopeSchema.parse(await local.get(apiRoutes.tenderRules(), { signal })).data,
        enabled,
        refetchOnWindowFocus: true,
        ...READ_RETRY,
    });

export const useTenderRuleActions = () => {
    const client = useQueryClient();
    const settle = () => client.invalidateQueries({ queryKey: tenderKeys.all });
    const save = useMutation({
        mutationFn: async (change: RuleSave) => unwrap(change.ruleId === null ? await createTenderRule(change.input) : await updateTenderRule(change.ruleId, change.input)),
        onSuccess: settle,
    });
    const remove = useMutation({
        mutationFn: async ({ ruleId, version }: { ruleId: string; version: number }) => unwrap(await deleteTenderRule(ruleId, { version })),
        onSuccess: settle,
    });
    return { save, remove };
};
