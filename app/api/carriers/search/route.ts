import { routes } from "@/lib/contract/routes";
import { relayRead } from "@/lib/utils/relay-read";
import { carrierSearchSchema } from "@/lib/validations/tenders";

export const GET = relayRead((request) => {
    const query = carrierSearchSchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    return query.success ? routes.carriersSearch(query.data) : null;
});
