import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { updateNotificationPreference } from "@/lib/actions/update-notification-preference";
import { updateQuietHours } from "@/lib/actions/update-quiet-hours";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type { NotificationPreferencesDto, QuietHoursDto, UpdateNotificationPreferenceDto } from "@/lib/contract/schemas";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { preferencesEnvelopeSchema } from "@/lib/validations/settings";

const preferenceKey = ["notification-preferences"] as const;

const switched = (preferences: NotificationPreferencesDto, { event, channel, enabled }: UpdateNotificationPreferenceDto): NotificationPreferencesDto => ({
    ...preferences,
    events: preferences.events.map((entry) => (entry.event === event ? { ...entry, channels: { ...entry.channels, [channel]: enabled } } : entry)),
});

export const useNotificationPreferences = () => {
    const client = useQueryClient();
    const set = (preferences: NotificationPreferencesDto) => client.setQueryData(preferenceKey, preferences);
    return {
        query: useQuery({
            queryKey: preferenceKey,
            queryFn: async ({ signal }) => preferencesEnvelopeSchema.parse(await local.get(apiRoutes.notificationPreferences(), { signal })).data,
            ...READ_RETRY,
        }),
        update: useMutation({
            mutationFn: async (input: UpdateNotificationPreferenceDto) => unwrap(await updateNotificationPreference(input)),
            onMutate: async (input) => {
                await client.cancelQueries({ queryKey: preferenceKey });
                const previous = client.getQueryData<NotificationPreferencesDto>(preferenceKey);
                if (previous) set(switched(previous, input));
                return { previous };
            },
            onError: (_error, _input, context) => {
                if (context?.previous) set(context.previous);
            },
            onSuccess: set,
        }),
        quietHours: useMutation({ mutationFn: async (input: QuietHoursDto) => unwrap(await updateQuietHours(input)), onSuccess: set }),
    };
};
