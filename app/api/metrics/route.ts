import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { metricsQuerySchema } from "@/lib/validations/dashboard";

export const GET = relayRead((request) => {
    const search = validSearch(request, metricsQuerySchema);
    return search === null ? null : `${routes.metricsGet()}${search}`;
});
