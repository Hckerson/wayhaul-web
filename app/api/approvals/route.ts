import { routes } from "@/lib/contract/routes";
import { relayRead, validSearch } from "@/lib/utils/relay-read";
import { approvalListQuerySchema } from "@/lib/validations/approvals";

export const GET = relayRead((request) => {
    const search = validSearch(request, approvalListQuerySchema);
    return search === null ? null : `${routes.approvalsList()}${search}`;
});
