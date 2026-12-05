"use client";
import { useId, useState } from "react";
import Button from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { SavedSearchDto } from "@/lib/contract/schemas";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { useSavedSearchActions } from "@/lib/hooks/use-saved";
import { SAVED } from "@/lib/saved/constants";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    search: SavedSearchDto;
    onClose: () => void;
}

const { rename: copy } = SAVED_COPY;

export default function SavedSearchRename({ search, onClose }: Props) {
    const fieldId = useId();
    const { update } = useSavedSearchActions();
    const announce = useAnnounce();
    const [name, setName] = useState(search.name);
    const [checked, setChecked] = useState(false);
    const failure = update.isError ? failureFrom(update.error) : null;
    const trimmed = name.trim();
    const valid = trimmed.length > 0 && trimmed.length <= SAVED.nameMax;

    const save = () => {
        setChecked(true);
        if (!valid) return;
        update.mutate(
            { searchId: search.id, input: { version: search.version, name: trimmed } },
            {
                onSuccess: (saved) => {
                    announce({ message: fillTemplate(SAVED_COPY.searches.renamed, { name: saved.name }) });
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
            title={copy.title}
            width="sm"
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
            <Field id={`${fieldId}-name`} label={copy.label} error={checked && !valid ? copy.invalid : failure ? errorMessage(failure) : undefined}>
                {(control) => (
                    <Input
                        {...control}
                        value={name}
                        maxLength={SAVED.nameMax}
                        onChange={(event) => {
                            setName(event.target.value);
                            update.reset();
                        }}
                    />
                )}
            </Field>
        </Dialog>
    );
}
