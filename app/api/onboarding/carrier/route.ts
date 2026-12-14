import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { carrierQuerySchema } from "@/lib/validations/carrier-onboarding";

export const GET = relayRead((request) => {
    const search = validSearch(request, carrierQuerySchema);
    return search === null ? null : `${routes.carrierOnboardingFind()}${search}`;
});
