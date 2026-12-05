"use client";
import ReorderControls from "@/components/common/reorder-controls";
import { LANE_COPY } from "@/lib/data/loads/post-copy";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    index: number;
    total: number;
    removable: boolean;
    onMove: (from: number, to: number) => void;
    onRemove: () => void;
}

export default function PostStopControls({ index, ...rest }: Props) {
    const label = { index: String(index + 1) };
    const labels = {
        grab: fillTemplate(LANE_COPY.grab, label),
        grabbed: fillTemplate(LANE_COPY.grabbed, label),
        moved: LANE_COPY.moved,
        dropped: LANE_COPY.dropped,
        cancelled: LANE_COPY.cancelled,
        moveUp: fillTemplate(LANE_COPY.moveUp, label),
        moveDown: fillTemplate(LANE_COPY.moveDown, label),
        remove: fillTemplate(LANE_COPY.remove, label),
        removeBlocked: LANE_COPY.removeMin,
    };
    return <ReorderControls index={index} labels={labels} {...rest} />;
}
