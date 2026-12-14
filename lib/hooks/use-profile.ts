import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cancelEmailChange } from "@/lib/actions/cancel-email-change";
import { changeEmail } from "@/lib/actions/change-email";
import { completeAvatarUpload } from "@/lib/actions/complete-avatar-upload";
import { reauthenticate } from "@/lib/actions/reauthenticate";
import { removeAvatar } from "@/lib/actions/remove-avatar";
import { requestAvatarUpload } from "@/lib/actions/request-avatar-upload";
import { resendEmailChange } from "@/lib/actions/resend-email-change";
import { updateProfile } from "@/lib/actions/update-profile";
import { local, storage } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { ProfileDto, ReauthenticateDto, UpdateProfileDto } from "@/lib/contract/schemas";
import type { ReauthResult } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { profileEnvelopeSchema } from "@/lib/validations/profile";

export const profileKeys = { all: ["profile"] as const, me: () => ["profile", "me"] as const };

export const useProfile = (initial?: ProfileDto) =>
    useQuery({
        queryKey: profileKeys.me(),
        queryFn: async ({ signal }) => profileEnvelopeSchema.parse(await local.get(apiRoutes.profile(), { signal })).data,
        initialData: initial,
        refetchOnWindowFocus: true,
        ...READ_RETRY,
    });

const useStore = () => {
    const client = useQueryClient();
    return {
        onSuccess: (profile: ProfileDto) => client.setQueryData(profileKeys.me(), profile),
        onError: () => void client.invalidateQueries({ queryKey: profileKeys.all }),
    };
};

export const useUpdateProfile = () => useMutation({ mutationFn: async (input: UpdateProfileDto) => unwrap(await updateProfile(input)), ...useStore() });

export const useChangeEmail = () => {
    const store = useStore();
    return {
        change: useMutation({ mutationFn: async (newEmail: string) => unwrap(await changeEmail({ newEmail })), onSuccess: store.onSuccess }),
        resend: useMutation({ mutationFn: async () => unwrap(await resendEmailChange()), ...store }),
        cancel: useMutation({ mutationFn: async () => unwrap(await cancelEmailChange()), ...store }),
    };
};

export const useReauthenticate = () => useMutation({ mutationFn: async (input: ReauthenticateDto): Promise<ReauthResult> => reauthenticate(input) });

export const useAvatar = (version: number) => {
    const store = useStore();
    const [progress, setProgress] = useState(0);
    const upload = useMutation({
        mutationFn: async (file: File) => {
            setProgress(0);
            const ticket = unwrap(await requestAvatarUpload({ fileName: file.name, contentType: file.type === "image/png" ? "image/png" : "image/jpeg", sizeBytes: file.size }));
            await storage.put(ticket.uploadUrl, file, setProgress);
            return unwrap(await completeAvatarUpload(ticket.uploadId, version));
        },
        ...store,
    });
    const remove = useMutation({ mutationFn: async () => unwrap(await removeAvatar(version)), ...store });
    return { upload, remove, progress };
};
