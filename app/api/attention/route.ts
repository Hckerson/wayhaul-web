import { routes } from "@/lib/contract/routes";
import { relayRead } from "@/lib/utils/relay-read";
import { attentionQuerySchema } from "@/lib/validations/attention";

export const GET = relayRead((request) => {
    const query = attentionQuerySchema.safeParse(Object.fromEntries(request.nextUrl.searchParams));
    return query.success ? routes.attentionList(query.data) : null;
});
