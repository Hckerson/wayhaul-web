import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { monitoringQuerySchema } from "@/lib/validations/compliance";

export const GET = relayRead((request) => {
    const search = validSearch(request, monitoringQuerySchema);
    return search === null ? null : `${routes.complianceMonitoring()}${search}`;
});
