import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { threadQuerySchema } from "@/lib/validations/messaging";

export const GET = relayRead((request) => {
    const search = validSearch(request, threadQuerySchema);
    return search === null ? null : `${routes.messagingThreads()}${search}`;
});
