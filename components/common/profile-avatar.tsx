"use client";
import Image from "next/image";
import { useState } from "react";
import Button from "@/components/ui/button";
import FileDrop from "@/components/ui/file-drop";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { ProfileDto } from "@/lib/contract/schemas";
import { PROFILE_COPY } from "@/lib/data/profile/copy";
import { useAvatar } from "@/lib/hooks/use-profile";
import { PROFILE } from "@/lib/profile/constants";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { BYTES_PER_MEGABYTE } from "@/lib/utils/format-number";

interface Props {
    profile: ProfileDto;
}

const copy = PROFILE_COPY.avatar;
const SIZE = 96;

const initialsOf = (name: string) =>
    name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? "")
        .join("");

export default function ProfileAvatar({ profile }: Props) {
    const { upload, remove, progress } = useAvatar(profile.version);
    const announce = useAnnounce();
    const [problems, setProblems] = useState<string[]>([]);
    const failed = (error: unknown) => {
        const failure = failureFrom(error);
        setProblems(failure ? [errorMessage(failure)] : []);
    };

    const receive = ([file]: File[]) => {
        if (!file) return;
        setProblems([]);
        upload.mutate(file, { onSuccess: () => announce({ message: copy.uploaded }), onError: failed });
    };

    return (
        <Panel label={copy.label}>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="border-border bg-background-muted grid size-24 shrink-0 place-items-center overflow-hidden border">
                    {profile.avatarUrl ? (
                        <Image src={profile.avatarUrl} alt={fillTemplate(copy.alt, { name: profile.fullName })} width={SIZE} height={SIZE} unoptimized className="size-full object-cover" />
                    ) : (
                        <span role="img" aria-label={fillTemplate(copy.alt, { name: profile.fullName })} className="text-text-muted text-h5 font-mono">
                            {initialsOf(profile.fullName)}
                        </span>
                    )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                    {profile.avatarUrl ? null : <p className="text-text-secondary text-xs">{copy.empty}</p>}
                    <FileDrop
                        label={profile.avatarUrl ? copy.replace : copy.drop}
                        accept={PROFILE.avatarTypes}
                        maxSizeMb={PROFILE.avatarMaxBytes / BYTES_PER_MEGABYTE}
                        maxFiles={1}
                        disabledReason={upload.isPending ? fillTemplate(copy.uploading, { percent: String(Math.round(progress * 100)) }) : undefined}
                        onFiles={receive}
                        onReject={setProblems}
                    />
                    <p className="text-text-muted text-xs">{copy.limits}</p>
                    {upload.isPending ? (
                        <p role="status" className="text-text-secondary text-xs">
                            {fillTemplate(copy.uploading, { percent: String(Math.round(progress * 100)) })}
                        </p>
                    ) : null}
                    {problems.map((message) => (
                        <p key={message} role="alert" className="text-error text-xs">
                            {message}
                        </p>
                    ))}
                    {profile.avatarUrl ? (
                        <Button tone="ghost" size="sm" className="self-start" pending={remove.isPending} onPress={() => remove.mutate(undefined, { onSuccess: () => announce({ message: copy.removed }), onError: failed })}>
                            {copy.remove}
                        </Button>
                    ) : null}
                </div>
            </div>
        </Panel>
    );
}
