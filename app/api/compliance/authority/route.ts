import { routes } from "@/lib/contract/routes";
import { relayRead } from "@/lib/utils/relay-read";
import { authorityQuerySchema } from "@/lib/validations/carrier-onboarding";

export const GET = relayRead((request) => {
    const query = authorityQuerySchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    return query.success ? routes.complianceLookupAuthority(query.data) : null;
});
