import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { supportQueueQuerySchema } from "@/lib/validations/support-console";

export const GET = relayRead((request) => {
    const search = validSearch(request, supportQueueQuerySchema);
    return search === null ? null : `${routes.supportQueue()}${search}`;
});
