import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { onboardingQuerySchema } from "@/lib/validations/onboarding";

export const GET = relayRead((request) => {
    const search = validSearch(request, onboardingQuerySchema);
    return search === null ? null : `${routes.onboardingShipper()}${search}`;
});
