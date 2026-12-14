import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { documentVaultQuerySchema } from "@/lib/validations/documents";

export const GET = relayRead((request) => {
    const search = validSearch(request, documentVaultQuerySchema);
    return search === null ? null : `${routes.documentsListOrg()}${search}`;
});
