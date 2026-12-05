import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { quoteDeskQuerySchema } from "@/lib/validations/quote-requests";

export const GET = relayRead((request) => {
    const search = validSearch(request, quoteDeskQuerySchema);
    return search === null ? null : `${routes.quoteDeskQueue()}${search}`;
});
