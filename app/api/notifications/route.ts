import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { notificationQuerySchema } from "@/lib/validations/notifications";

export const GET = relayRead((request) => {
    const search = validSearch(request, notificationQuerySchema);
    return search === null ? null : `${routes.notificationsList()}${search}`;
});
