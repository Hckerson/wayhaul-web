import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { settlementQuerySchema } from "@/lib/validations/settlements";

export const GET = relayRead((request) => {
    const search = validSearch(request, settlementQuerySchema);
    return search === null ? null : `${routes.settlementsFindAll()}${search}`;
});
