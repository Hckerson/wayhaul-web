"use client";
import clsx from "clsx";
import { useRef, useState, type KeyboardEvent } from "react";
import { ArrowDown, ArrowUp, Draggable, TrashCan } from "@carbon/icons-react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import IconButton from "@/components/ui/icon-button";
import { FOCUS_RING } from "@/lib/ui/constants";
import type { ReorderLabels } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    index: number;
    total: number;
    labels: ReorderLabels;
    removable: boolean;
    onMove: (from: number, to: number) => void;
    onRemove: () => void;
}

const position = (index: number, total: number) => ({ position: String(index + 1), total: String(total) });

export default function ReorderControls({ index, total, labels, removable, onMove, onRemove }: Props) {
    const [grabbed, setGrabbed] = useState(false);
    const origin = useRef(index);
    const announce = useAnnounce();

    const move = (to: number) => {
        if (to < 0 || to >= total || to === index) return;
        onMove(index, to);
        announce({ message: fillTemplate(labels.moved, position(to, total)) });
    };

    const keys = (event: KeyboardEvent<HTMLButtonElement>) => {
        if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            if (!grabbed) origin.current = index;
            announce({ message: grabbed ? fillTemplate(labels.dropped, position(index, total)) : labels.grabbed });
            setGrabbed(!grabbed);
            return;
        }
        if (!grabbed) return;
        if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.preventDefault();
            move(event.key === "ArrowUp" ? index - 1 : index + 1);
        }
        if (event.key === "Escape") {
            event.preventDefault();
            setGrabbed(false);
            if (origin.current !== index) onMove(index, origin.current);
            announce({ message: labels.cancelled });
        }
    };

    return (
        <div className="flex items-center gap-0.5">
            <button
                type="button"
                aria-label={labels.grab}
                aria-pressed={grabbed}
                onKeyDown={keys}
                onBlur={() => setGrabbed(false)}
                className={clsx(FOCUS_RING, "grid size-7 cursor-grab place-items-center transition-colors max-sm:hidden", grabbed ? "bg-text text-text-inverse" : "text-text-muted hover:text-text")}
            >
                <Draggable aria-hidden className="size-3.5" />
            </button>
            <IconButton label={labels.moveUp} icon={ArrowUp} tone="ghost" size="sm" isDisabled={index === 0} onPress={() => move(index - 1)} />
            <IconButton label={labels.moveDown} icon={ArrowDown} tone="ghost" size="sm" isDisabled={index === total - 1} onPress={() => move(index + 1)} />
            <IconButton label={labels.remove} icon={TrashCan} tone="ghost" size="sm" disabledReason={removable ? undefined : labels.removeBlocked} onPress={onRemove} />
        </div>
    );
}
