"use client";
import clsx from "clsx";
import AmendmentComparison from "@/components/common/amendment-comparison";
import AmendmentDecision from "@/components/common/amendment-decision";
import AmendmentHeader from "@/components/common/amendment-header";
import AmendmentMoney from "@/components/common/amendment-money";
import AmendmentTrip from "@/components/common/amendment-trip";
import type { AmendmentDto, LoadDto } from "@/lib/contract/schemas";
import { useAmendment, useLoad } from "@/lib/hooks/use-loads";
import type { Crumb } from "@/lib/types";

interface Props {
    initial: AmendmentDto;
    initialLoad: LoadDto;
    trail: readonly Crumb[];
}

const SLOT = "flex flex-col gap-4 empty:hidden";
const COLUMN = "contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4";

export default function AmendmentReview({ initial, initialLoad, trail }: Props) {
    const query = useAmendment(initial.loadId, initial.id, initial);
    const amendment = query.data;
    const { data: load = initialLoad } = useLoad(initialLoad.id, initialLoad);

    return (
        <>
            <AmendmentHeader amendment={amendment} load={load} trail={trail} onExpire={() => void query.refetch()} />
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
                <div className={COLUMN}>
                    <div className={clsx(SLOT, "order-1")}>
                        <AmendmentComparison amendment={amendment} />
                    </div>
                    <div className={clsx(SLOT, "order-3")}>
                        <AmendmentTrip amendment={amendment} load={load} />
                    </div>
                </div>
                <div className={COLUMN}>
                    <div className={clsx(SLOT, "order-2")}>
                        <AmendmentMoney amendment={amendment} />
                    </div>
                    <div className={clsx(SLOT, "order-4")}>
                        <AmendmentDecision amendment={amendment} load={load} />
                    </div>
                </div>
            </div>
        </>
    );
}
