"use client";
import { useId, useState } from "react";
import AlertFields from "@/components/common/alert-fields";
import Button from "@/components/ui/button";
import DateField from "@/components/ui/date-field";
import Dialog from "@/components/ui/dialog";
import Field from "@/components/ui/field";
import Switch from "@/components/ui/switch";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { DATE_VALUE_FORMAT } from "@/lib/constants";
import type { SavedSearchDto } from "@/lib/contract/schemas";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { useSavedSearchActions } from "@/lib/hooks/use-saved";
import { dayStart } from "@/lib/saved/search";
import type { AlertSettings } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { dateFormatter, todayValue } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    search: SavedSearchDto;
    smsAvailable: boolean;
    onClose: () => void;
}

const { alerts: copy } = SAVED_COPY;

export default function SavedSearchAlerts({ search, smsAvailable, onClose }: Props) {
    const fieldId = useId();
    const { update } = useSavedSearchActions();
    const announce = useAnnounce();
    const [settings, setSettings] = useState<AlertSettings>({ channels: [...search.alert.channels], frequency: search.alert.frequency });
    const [paused, setPaused] = useState(search.alert.paused);
    const [until, setUntil] = useState<string | null>(search.alert.pausedUntil ? dateFormatter(search.alert.pausedUntil, DATE_VALUE_FORMAT) : null);
    const [checked, setChecked] = useState(false);
    const [today] = useState(todayValue);
    const failure = update.isError ? failureFrom(update.error) : null;
    const channelOk = paused || settings.channels.length > 0;

    const save = () => {
        setChecked(true);
        if (!channelOk) return;
        update.mutate(
            { searchId: search.id, input: { version: search.version, channels: settings.channels, frequency: settings.frequency, paused, pausedUntil: paused && until ? dayStart(until) : null } },
            {
                onSuccess: (saved) => {
                    announce({ message: fillTemplate(copy.saved, { name: saved.name }) });
                    onClose();
                },
            },
        );
    };

    return (
        <Dialog
            isOpen
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            title={fillTemplate(copy.title, { name: search.name })}
            footer={
                <>
                    <Button tone="ghost" onPress={onClose}>
                        {copy.cancel}
                    </Button>
                    <Button tone="ink" pending={update.isPending} onPress={save}>
                        {copy.save}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <AlertFields value={settings} onChange={setSettings} smsAvailable={smsAvailable} error={checked && !channelOk ? copy.noChannel : undefined} />
                <div className="border-border flex flex-col gap-3 border-t pt-3">
                    <Switch label={copy.pause} isSelected={paused} onChange={setPaused} />
                    {paused ? (
                        <Field id={`${fieldId}-until`} label={copy.until} hint={copy.untilHint}>
                            {(control) => <DateField {...control} value={until} onChange={setUntil} min={today} />}
                        </Field>
                    ) : null}
                </div>
                {failure ? (
                    <p role="alert" className="text-error text-xs">
                        {errorMessage(failure)}
                    </p>
                ) : null}
            </div>
        </Dialog>
    );
}
