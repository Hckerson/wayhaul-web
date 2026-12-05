import { useQuery } from "@tanstack/react-query";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import { onboardingEnvelopeSchema } from "@/lib/validations/dashboard";

export const onboardingKeys = {
    tasks: () => ["organization", "onboarding"] as const,
};

export const useOnboarding = () =>
    useQuery({
        queryKey: onboardingKeys.tasks(),
        queryFn: async ({ signal }) => onboardingEnvelopeSchema.parse(await local.get(apiRoutes.onboarding(), { signal })).data,
        retry: false,
    });
