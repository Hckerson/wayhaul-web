"use server";
import { actionFailure, backendPost, readJson } from "@/lib/api-server";
import { routes } from "@/lib/contract/routes";
import type { LoadExportRequestDto } from "@/lib/contract/schemas";
import { REAUTH_REQUIRED } from "@/lib/profile/constants";
import { contractFailure, invalidInput } from "@/lib/utils/action-result";
import { withSessionAction } from "@/lib/utils/with-action";
import { exportJobEnvelopeSchema, exportRequestSchema } from "@/lib/validations/freight";
import { reauthDetailsSchema } from "@/lib/validations/profile";

export const requestAuditExport = withSessionAction(async (_context, input: LoadExportRequestDto) => {
    const parsed = exportRequestSchema.safeParse({ ...input, dataset: "audit" });
    if (!parsed.success) return invalidInput();
    const upstream = await backendPost(routes.exportsCreate(), parsed.data);
    const body = await readJson(upstream);
    if (!upstream.ok) {
        const details = reauthDetailsSchema.safeParse(body);
        return { ...actionFailure(upstream), ...(details.success && details.data.reason === REAUTH_REQUIRED ? { message: REAUTH_REQUIRED } : {}) };
    }
    const envelope = exportJobEnvelopeSchema.safeParse(body);
    return envelope.success ? { ok: true as const, data: envelope.data.data } : contractFailure();
});
