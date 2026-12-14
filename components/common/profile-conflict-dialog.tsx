"use client";
import Button from "@/components/ui/button";
import Dialog from "@/components/ui/dialog";
import type { ProfileDto } from "@/lib/contract/schemas";
import { PROFILE_COPY } from "@/lib/data/profile/copy";
import { PROFILE } from "@/lib/profile/constants";
import type { ProfileField, ProfileValues } from "@/lib/types";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    isOpen: boolean;
    saved: ProfileDto;
    mine: ProfileValues;
    pending: boolean;
    onReapply: () => void;
    onDiscard: () => void;
}

const copy = PROFILE_COPY.conflict;
const FIELDS: readonly ProfileField[] = ["fullName", "phoneNumber"];
const LABELS: Record<ProfileField, string> = { fullName: PROFILE_COPY.details.name, phoneNumber: PROFILE_COPY.details.phone };

export default function ProfileConflictDialog({ isOpen, saved, mine, pending, onReapply, onDiscard }: Props) {
    const savedOf = (field: ProfileField) => (field === "fullName" ? saved.fullName : (saved.phoneNumber ?? ""));
    const changed = FIELDS.filter((field) => savedOf(field) !== mine[field].trim());

    return (
        <Dialog
            role="alertdialog"
            isOpen={isOpen}
            onOpenChange={(open) => (open || pending ? undefined : onDiscard())}
            title={fillTemplate(copy.title, { name: saved.updatedBy ?? saved.fullName, time: dateFormatter(saved.updatedAt, PROFILE.timeFormat) })}
            description={copy.body}
            dismissable={!pending}
            width="sm"
            footer={
                <>
                    <Button tone="ghost" isDisabled={pending} onPress={onDiscard}>
                        {copy.discard}
                    </Button>
                    <Button tone="ink" pending={pending} onPress={onReapply}>
                        {copy.reapply}
                    </Button>
                </>
            }
        >
            <dl className="flex flex-col gap-2 text-xs">
                {changed.map((field) => (
                    <div key={field} className="flex flex-col gap-0.5">
                        <dt className="haulr-label text-text-muted">{LABELS[field]}</dt>
                        <dd className="text-text-secondary">
                            {copy.theirs}: <span className="text-text">{savedOf(field) || copy.empty}</span> · {copy.yours}: <span className="text-text">{mine[field].trim() || copy.empty}</span>
                        </dd>
                    </div>
                ))}
            </dl>
        </Dialog>
    );
}
