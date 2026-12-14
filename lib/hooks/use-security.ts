import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { changePassword } from "@/lib/actions/change-password";
import { confirmMfa } from "@/lib/actions/confirm-mfa";
import { regenerateBackupCodes } from "@/lib/actions/regenerate-backup-codes";
import { removeMfa } from "@/lib/actions/remove-mfa";
import { revokeOtherSessions } from "@/lib/actions/revoke-other-sessions";
import { revokeSession } from "@/lib/actions/revoke-session";
import { startMfa } from "@/lib/actions/start-mfa";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { ChangePasswordDto, ConfirmMfaDto, SecurityDto, SessionDto } from "@/lib/contract/schemas";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { securityEnvelopeSchema, sessionsEnvelopeSchema } from "@/lib/validations/settings";

export const securityKeys = { all: ["security"] as const, overview: () => ["security", "overview"] as const, sessions: () => ["security", "sessions"] as const };

export const useSecurity = () =>
    useQuery({
        queryKey: securityKeys.overview(),
        queryFn: async ({ signal }) => securityEnvelopeSchema.parse(await local.get(apiRoutes.security(), { signal })).data,
        ...READ_RETRY,
    });

const useSecurityStore = () => {
    const client = useQueryClient();
    return {
        set: (security: SecurityDto) => client.setQueryData(securityKeys.overview(), security),
        refresh: () => void client.invalidateQueries({ queryKey: securityKeys.all }),
        signedOutOthers: () => void client.invalidateQueries({ queryKey: securityKeys.sessions() }),
    };
};

export const useChangePassword = () => {
    const store = useSecurityStore();
    return useMutation({
        mutationFn: async (input: ChangePasswordDto) => unwrap(await changePassword(input)),
        onSuccess: (security) => {
            store.set(security);
            store.signedOutOthers();
        },
    });
};

export const useMfa = () => {
    const store = useSecurityStore();
    return {
        start: useMutation({ mutationFn: async () => unwrap(await startMfa()) }),
        confirm: useMutation({ mutationFn: async (input: ConfirmMfaDto) => unwrap(await confirmMfa(input)), onSuccess: ({ security }) => store.set(security) }),
        regenerate: useMutation({ mutationFn: async () => unwrap(await regenerateBackupCodes()), onSuccess: ({ security }) => store.set(security) }),
        remove: useMutation({ mutationFn: async () => unwrap(await removeMfa()), onSuccess: store.set, onError: store.refresh }),
    };
};

export const useSessions = () => {
    const client = useQueryClient();
    const set = (sessions: SessionDto[]) => client.setQueryData(securityKeys.sessions(), sessions);
    const refresh = () => void client.invalidateQueries({ queryKey: securityKeys.sessions() });
    return {
        query: useQuery({
            queryKey: securityKeys.sessions(),
            queryFn: async ({ signal }) => sessionsEnvelopeSchema.parse(await local.get(apiRoutes.sessions(), { signal })).data,
            refetchOnWindowFocus: true,
            ...READ_RETRY,
        }),
        revoke: useMutation({ mutationFn: async (sessionId: string) => unwrap(await revokeSession(sessionId)), onSuccess: set, onError: refresh }),
        revokeOthers: useMutation({ mutationFn: async () => unwrap(await revokeOtherSessions()), onSuccess: set }),
    };
};
