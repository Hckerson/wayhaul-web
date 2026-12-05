"use client";
import Link from "next/link";
import { nanoid } from "nanoid";
import { useId, useState } from "react";
import AlertFields from "@/components/common/alert-fields";
import Button from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { appRoutes } from "@/lib/app-routes";
import { QUIET_LINK } from "@/lib/auth/constants";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { useSavedSearchActions } from "@/lib/hooks/use-saved";
import { criteriaText, searchSummary } from "@/lib/load-board/search";
import { DEFAULT_ALERT, SAVED } from "@/lib/saved/constants";
import { searchName } from "@/lib/saved/search";
import type { AlertSettings, LoadBoardQuery } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    isOpen: boolean;
    onOpenChange: (isOpen: boolean) => void;
    query: LoadBoardQuery;
    smsAvailable: boolean;
    onSaved: (searchId: string) => void;
}

const { save: copy, alerts, rename } = SAVED_COPY;

export default function SaveSearchDialog({ isOpen, onOpenChange, query, smsAvailable, onSaved }: Props) {
    const fieldId = useId();
    const { create } = useSavedSearchActions();
    const announce = useAnnounce();
    const [key] = useState(nanoid);
    const [name, setName] = useState(() => searchName(query));
    const [settings, setSettings] = useState<AlertSettings>(DEFAULT_ALERT);
    const [checked, setChecked] = useState(false);
    const failure = create.isError ? failureFrom(create.error) : null;
    const nameOk = name.trim().length > 0 && name.trim().length <= SAVED.nameMax;
    const channelOk = settings.channels.length > 0;

    const save = () => {
        setChecked(true);
        if (!nameOk || !channelOk) return;
        create.mutate(
            { name: name.trim(), query: criteriaText(query), channels: settings.channels, frequency: settings.frequency, idempotencyKey: key },
            {
                onSuccess: (search) => {
                    announce({ message: fillTemplate(copy.saved, { name: search.name }) });
                    onSaved(search.id);
                },
            },
        );
    };

    return (
        <Dialog
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            title={copy.title}
            footer={
                <>
                    <Button tone="ghost" onPress={() => onOpenChange(false)}>
                        {copy.cancel}
                    </Button>
                    <Button tone="ink" pending={create.isPending} onPress={save}>
                        {copy.confirm}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                <p className="flex flex-col gap-1 text-xs">
                    <span className="haulr-label text-text-muted">{copy.criteria}</span>
                    <span className="text-text-secondary">{searchSummary(query)}</span>
                </p>
                <Field id={`${fieldId}-name`} label={copy.name} error={checked && !nameOk ? rename.invalid : failure?.errorClass === "validation" ? errorMessage(failure) : undefined}>
                    {(control) => (
                        <Input
                            {...control}
                            value={name}
                            maxLength={SAVED.nameMax}
                            onChange={(event) => {
                                setName(event.target.value);
                                create.reset();
                            }}
                        />
                    )}
                </Field>
                <AlertFields value={settings} onChange={setSettings} smsAvailable={smsAvailable} error={checked && !channelOk ? alerts.noChannel : undefined} />
                {failure?.errorClass === "conflict" ? (
                    <p role="alert" className="text-error flex flex-wrap gap-x-2 text-xs">
                        {fillTemplate(copy.limit, { limit: String(SAVED.searchLimit) })}
                        <Link href={appRoutes.saved()} className={QUIET_LINK}>
                            {copy.manage}
                        </Link>
                    </p>
                ) : failure && failure.errorClass !== "validation" ? (
                    <p role="alert" className="text-error text-xs">
                        {errorMessage(failure)}
                    </p>
                ) : null}
            </div>
        </Dialog>
    );
}
