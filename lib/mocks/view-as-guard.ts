import { HTTP_STATUS } from "@/lib/constants";
import { routes } from "@/lib/contract/routes";
import { MOCK_SUPPORT_MESSAGES as messages } from "@/lib/data/mocks/support";
import { fail, ok } from "@/lib/mocks/http";
import { withReason } from "@/lib/mocks/profile-views";
import { signViewAsToken } from "@/lib/mocks/session-token";
import { mockStore } from "@/lib/mocks/store";
import { ticketOf } from "@/lib/mocks/support-store";
import { viewAsOfToken } from "@/lib/mocks/view-as-claims";
import { VIEW_AS_REASONS } from "@/lib/support/constants";
import type { MockRequest, MockResponse } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

const covers = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

const NEVER: readonly string[] = [
    routes.paymentMethodsFindAll(),
    routes.payoutMethodsAttach(),
    routes.carrierOnboardingSavePayout(),
    routes.exportsCreate(),
    routes.authReauthenticate(),
];

const SECURITY: readonly string[] = [
    routes.settingsChangePassword(),
    routes.settingsStartMfa(),
    routes.settingsConfirmMfa(),
    routes.settingsRegenerateBackupCodes(),
    routes.settingsRemoveMfa(),
    routes.settingsSessions(),
    routes.usersChangeEmail(),
];

const SESSION_ROUTES: readonly string[] = [routes.supportViewAs(), routes.supportEndViewAs()];

export const viewAsGate = async (request: MockRequest, method: string, path: string): Promise<MockResponse | null> => {
    const found = await viewAsOfToken(request.token);
    const claims = found?.claims;
    if (!claims || SESSION_ROUTES.includes(path)) return null;
    const ticket = ticketOf(claims.vas.ticket);
    if (!ticket || ticket.status === "resolved") return withReason(fail(HTTP_STATUS.conflict, messages.ended, request.path), VIEW_AS_REASONS.ended);
    if (method === "POST" && path === routes.authRefresh()) {
        const member = [...mockStore().users.values()].find((user) => user.id === found.subject);
        if (!member) return fail(HTTP_STATUS.unauthorized, messages.notViewing, request.path);
        const { id, name, email, role, roles } = member;
        return ok(HTTP_STATUS.ok, { user: { id, name, email, role, roles }, accessToken: await signViewAsToken(member, claims) });
    }
    if (NEVER.some((prefix) => covers(path, prefix))) return withReason(fail(HTTP_STATUS.forbidden, messages.blocked, request.path), VIEW_AS_REASONS.blocked);
    if (method === "GET") return null;
    if (SECURITY.some((prefix) => covers(path, prefix))) return withReason(fail(HTTP_STATUS.forbidden, messages.blocked, request.path), VIEW_AS_REASONS.blocked);
    return claims.vas.mode === "write" ? null : withReason(fail(HTTP_STATUS.forbidden, fillTemplate(messages.readOnly, { member: claims.vas.member }), request.path), VIEW_AS_REASONS.readOnly);
};
