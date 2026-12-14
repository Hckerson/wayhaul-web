"use server";
import { actionFailure, backendPost, readJson } from "@/lib/api-server";
import { routes } from "@/lib/contract/routes";
import type { ReauthenticateDto } from "@/lib/contract/schemas";
import { contractFailure, invalidInput } from "@/lib/utils/action-result";
import { openSession } from "@/lib/utils/session";
import { withSessionAction } from "@/lib/utils/with-action";
import { reauthDetailsSchema, reauthenticateSchema } from "@/lib/validations/profile";

export const reauthenticate = withSessionAction(async (_context, input: ReauthenticateDto) => {
    const parsed = reauthenticateSchema.safeParse(input);
    if (!parsed.success) return invalidInput();
    const upstream = await backendPost(routes.authReauthenticate(), parsed.data);
    const body = await readJson(upstream);
    if (upstream.ok) return (await openSession(body)) ? { ok: true as const, data: null } : contractFailure();
    const details = reauthDetailsSchema.safeParse(body);
    return { ...actionFailure(upstream), attemptsRemaining: details.success ? details.data.attemptsRemaining : undefined, codeRequired: details.success && details.data.reason === "codeRequired" };
});
