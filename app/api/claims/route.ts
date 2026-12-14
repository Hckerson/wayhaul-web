import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { claimListQuerySchema } from "@/lib/validations/claims";

export const GET = relayRead((request) => {
    const search = validSearch(request, claimListQuerySchema);
    return search === null ? null : `${routes.claimsList()}${search}`;
});
