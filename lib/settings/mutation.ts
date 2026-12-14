import "server-only";
import { z } from "zod";
import { actionFailure, backendFetch, readJson } from "@/lib/api-server";
import { HTTP_STATUS } from "@/lib/constants";
import { REAUTH_REQUIRED } from "@/lib/profile/constants";
import type { ActionResult, MutationMethod } from "@/lib/types";
import { contractFailure } from "@/lib/utils/action-result";

const REFUSALS: readonly number[] = [HTTP_STATUS.forbidden, HTTP_STATUS.notFound, HTTP_STATUS.conflict, HTTP_STATUS.unprocessable];

const refusalSchema = z.object({ message: z.string().optional(), reason: z.string().optional() });

export const settingsMutation = async <T>(path: string, body: unknown, envelope: z.ZodType<{ data: T }>, method: MutationMethod | "PUT" = "POST"): Promise<ActionResult<T>> => {
    const upstream = await backendFetch(path, { method, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const reply = await readJson(upstream);
    if (!upstream.ok) {
        const refusal = refusalSchema.safeParse(reply);
        const details = refusal.success ? refusal.data : {};
        const message = details.reason === REAUTH_REQUIRED ? REAUTH_REQUIRED : REFUSALS.includes(upstream.status) ? details.message : undefined;
        return { ...actionFailure(upstream), ...(message ? { message } : {}) };
    }
    const parsed = envelope.safeParse(reply);
    return parsed.success ? { ok: true, data: parsed.data.data } : contractFailure();
};
