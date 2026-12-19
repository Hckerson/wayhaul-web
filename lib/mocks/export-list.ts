import { HTTP_STATUS } from "@/lib/constants";
import { exportJobDtoSchema } from "@/lib/contract/schemas";
import { MOCK_AUDIT_EXPORT } from "@/lib/data/mocks/audit";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { fail, ok } from "@/lib/mocks/http";
import { exportJobsOf, exportView } from "@/lib/mocks/load-exports";

export const listExports = withCaller(({ path }, _params, caller) => {
    const dataset = exportJobDtoSchema.shape.dataset.safeParse(new URLSearchParams(path.split("?")[1] ?? "").get("dataset"));
    if (!dataset.success) return fail(HTTP_STATUS.badRequest, FREIGHT_MESSAGES.invalid, path);
    const mine = caller.staff || !caller.organisation ? [] : exportJobsOf(caller.organisation, dataset.data);
    return ok(HTTP_STATUS.ok, { items: mine.toSorted((left, right) => right.createdAt - left.createdAt).slice(0, MOCK_AUDIT_EXPORT.listSize).map(exportView) });
});
