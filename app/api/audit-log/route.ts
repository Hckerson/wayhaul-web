import { routes } from "@/lib/contract/routes";
import { relayRead } from "@/lib/utils/relay-read";
import { auditQuerySchema } from "@/lib/validations/compliance";

export const GET = relayRead((request) => {
    const query = auditQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    return query.success ? routes.auditList(query.data) : null;
});
