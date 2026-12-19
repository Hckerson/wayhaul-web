import { routes } from "@/lib/contract/routes";
import { relayRead } from "@/lib/utils/relay-read";
import { queueQuerySchema } from "@/lib/validations/compliance";

export const GET = relayRead((request) => {
    const query = queueQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    return query.success ? routes.complianceQueue(query.data) : null;
});
