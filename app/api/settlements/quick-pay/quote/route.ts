import { routes } from "@/lib/contract/routes";
import { relayRead } from "@/lib/utils/relay-read";
import { quoteQuerySchema } from "@/lib/validations/settlements";

export const GET = relayRead((request) => {
    const query = quoteQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    return query.success ? routes.settlementsQuickPayQuote({ settlementIds: query.data.settlementIds.join(",") }) : null;
});
