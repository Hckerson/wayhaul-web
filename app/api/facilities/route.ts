import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { facilityListQuerySchema } from "@/lib/validations/facilities";

export const GET = relayRead((request) => {
    const search = validSearch(request, facilityListQuerySchema);
    return search === null ? null : `${routes.facilitiesFindAll()}${search}`;
});
