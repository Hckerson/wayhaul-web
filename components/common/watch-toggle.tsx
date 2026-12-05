"use client";
import { View, ViewFilled } from "@carbon/icons-react";
import ToggleButton from "@/components/ui/toggle-button";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { useWatchLoad } from "@/lib/hooks/use-saved";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    loadId: string;
    watched: boolean;
}

const { watch: copy } = SAVED_COPY;

export default function WatchToggle({ loadId, watched }: Props) {
    const watch = useWatchLoad();
    const announce = useAnnounce();
    const words = { load: loadId };

    return (
        <ToggleButton
            isSelected={watched}
            icon={watched ? ViewFilled : View}
            aria-label={fillTemplate(copy.label, words)}
            onChange={(next) =>
                watch.mutate(
                    { loadId, watched: next },
                    {
                        onSuccess: () => announce({ message: fillTemplate(next ? copy.added : copy.removed, words) }),
                        onError: (error) => {
                            const failure = failureFrom(error);
                            announce({ message: failure?.errorClass === "validation" ? errorMessage(failure) : SAVED_COPY.watched.failed, tone: "assertive" });
                        },
                    },
                )
            }
        >
            {watched ? copy.on : copy.off}
        </ToggleButton>
    );
}
