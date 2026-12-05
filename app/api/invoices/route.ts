import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { invoiceListQuerySchema } from "@/lib/validations/billing";

export const GET = relayRead((request) => {
    const search = validSearch(request, invoiceListQuerySchema);
    return search === null ? null : `${routes.invoicesFindAll()}${search}`;
});
