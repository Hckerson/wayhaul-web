"use client";
import { useState } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import type { FacilityDto } from "@/lib/contract/schemas";
import { FACILITIES_COPY } from "@/lib/data/facilities/copy";
import { useFacilityActions } from "@/lib/hooks/use-facilities";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    facility: FacilityDto;
    onDone: () => void;
}

const copy = FACILITIES_COPY;

export default function FacilityLifecycle({ facility, onDone }: Props) {
    const { archive, remove } = useFacilityActions();
    const announce = useAnnounce();
    const [asking, setAsking] = useState(false);
    const name = { name: facility.name };
    const failure = failureFrom(remove.error ?? archive.error);
    const used = failureFrom(remove.error)?.errorClass === "conflict";

    const toggle = (archived: boolean) =>
        archive.mutate(
            { facilityId: facility.id, version: facility.version, archived },
            {
                onSuccess: () => {
                    announce({ message: fillTemplate(archived ? copy.archived : copy.restored, name) });
                    setAsking(false);
                    onDone();
                },
            },
        );

    const confirm = () =>
        remove.mutate(
            { facilityId: facility.id, version: facility.version },
            {
                onSuccess: () => {
                    announce({ message: fillTemplate(copy.removed, name) });
                    setAsking(false);
                    onDone();
                },
            },
        );

    return (
        <div className="flex flex-wrap gap-2">
            <Button tone="ghost" size="sm" pending={archive.isPending && !asking} onPress={() => toggle(!facility.archived)}>
                {facility.archived ? copy.menu.restore : copy.menu.archive}
            </Button>
            <Button tone="ghost" size="sm" onPress={() => setAsking(true)}>
                {copy.menu.remove}
            </Button>
            <ConfirmDialog
                isOpen={asking}
                onOpenChange={setAsking}
                title={fillTemplate(copy.remove.title, name)}
                consequence={used ? fillTemplate(copy.remove.used, name) : copy.remove.body}
                confirmLabel={used ? copy.remove.archiveInstead : copy.remove.confirm}
                cancelLabel={copy.remove.cancel}
                destructive={!used}
                pending={remove.isPending || archive.isPending}
                error={failure && !used ? errorMessage(failure) : undefined}
                onConfirm={() => (used ? toggle(true) : confirm())}
            />
        </div>
    );
}
