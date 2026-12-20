import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { financePageSchema } from "@/lib/validations/finance";

export const GET = relayRead((request) => {
    const search = validSearch(request, financePageSchema);
    return search === null ? null : `${routes.financePayoutFailures()}${search}`;
});
