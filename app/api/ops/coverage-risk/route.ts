import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { coverageQuerySchema } from "@/lib/validations/ops-dashboard";

export const GET = relayRead((request) => {
    const search = validSearch(request, coverageQuerySchema);
    return search === null ? null : `${routes.opsCoverageRisk()}${search}`;
});
