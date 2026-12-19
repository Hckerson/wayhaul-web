"use client";
import { useState, useSyncExternalStore } from "react";
import Button from "@/components/ui/button";
import Select from "@/components/ui/select";
import Switch from "@/components/ui/switch";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { QuietHoursDto } from "@/lib/contract/schemas";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";
import { useNotificationPreferences } from "@/lib/hooks/use-notification-preferences";
import { QUIET_TIMES } from "@/lib/settings/constants";
import { refusalText } from "@/lib/utils/refusal-text";
import { fillTemplate } from "@/lib/utils/fill-template";
import { quietHoursSchema } from "@/lib/validations/settings";

interface Props {
    quietHours: QuietHoursDto;
}

const copy = SETTINGS_COPY.quiet;
const TIME_OPTIONS = QUIET_TIMES.map((value) => ({ value, label: value }));
const still = () => () => undefined;
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export default function SettingsQuietHours({ quietHours }: Props) {
    const { quietHours: save } = useNotificationPreferences();
    const announce = useAnnounce();
    const [draft, setDraft] = useState(quietHours);
    const [problem, setProblem] = useState<string | null>(null);
    const zone = useSyncExternalStore(still, browserZone, () => quietHours.timeZone);
    const changed = draft.enabled !== quietHours.enabled || draft.start !== quietHours.start || draft.end !== quietHours.end || (draft.enabled && quietHours.timeZone !== zone);

    const submit = () => {
        const parsed = quietHoursSchema.safeParse({ ...draft, timeZone: zone });
        if (!parsed.success) return setProblem(copy.same);
        setProblem(null);
        save.mutate(parsed.data, { onSuccess: () => announce({ message: copy.saved }), onError: (error) => setProblem(refusalText(error)) });
    };

    return (
        <section aria-labelledby="settings-quiet-hours" className="border-border flex flex-col gap-3 border-t px-4 py-3">
            <h3 id="settings-quiet-hours" className="haulr-label text-text-muted">
                {copy.label}
            </h3>
            <p className="text-text-secondary text-xs">{copy.intro}</p>
            <Switch label={copy.enabled} isSelected={draft.enabled} onChange={(enabled) => setDraft({ ...draft, enabled })} />
            {draft.enabled ? (
                <div className="flex flex-wrap items-end gap-3">
                    <Select label={copy.start} options={TIME_OPTIONS} value={draft.start} onChange={(start) => setDraft({ ...draft, start })} size="sm" className="w-28" />
                    <Select label={copy.end} options={TIME_OPTIONS} value={draft.end} onChange={(end) => setDraft({ ...draft, end })} size="sm" className="w-28" invalid={problem !== null} />
                    <span className="text-text-muted pb-1.5 text-xs">{fillTemplate(copy.zone, { zone })}</span>
                </div>
            ) : null}
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
            {changed ? (
                <Button tone="outline" size="sm" className="self-start" pending={save.isPending} pendingLabel={copy.saving} onPress={submit}>
                    {copy.save}
                </Button>
            ) : null}
        </section>
    );
}
