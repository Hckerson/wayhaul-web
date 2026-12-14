"use client";
import LoadPosition from "@/components/common/load-position";
import LoadTimeline from "@/components/common/load-timeline";
import Panel from "@/components/ui/panel";
import type { LoadDto } from "@/lib/contract/schemas";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { useLoadPositions } from "@/lib/hooks/use-load-positions";

interface Props {
    load: LoadDto;
}

export default function ExceptionTrace({ load }: Props) {
    const positions = useLoadPositions(load.id);

    return (
        <>
            <Panel label={EXCEPTION_COPY.context.tracking}>
                <LoadPosition load={load} positions={positions.data} />
            </Panel>
            <LoadTimeline key={load.id} initial={load} />
        </>
    );
}
