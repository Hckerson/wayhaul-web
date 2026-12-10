import { routes } from "@/lib/contract/routes";
import { relayRead } from "@/lib/utils/relay-read";
import { geocodeQuerySchema } from "@/lib/validations/facilities";

export const GET = relayRead((request) => {
    const query = geocodeQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    return query.success ? routes.facilitiesGeocode(query.data) : null;
});
