import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { exceptionQuerySchema } from "@/lib/validations/exceptions";

export const GET = relayRead((request) => {
    const search = validSearch(request, exceptionQuerySchema);
    return search === null ? null : `${routes.exceptionsQueue()}${search}`;
});
