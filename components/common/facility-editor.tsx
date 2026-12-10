"use client";
import FacilityForm from "@/components/common/facility-form";
import SectionFailure from "@/components/common/section-failure";
import Drawer from "@/components/ui/drawer";
import Skeleton from "@/components/ui/skeleton";
import { FACILITY_EDITOR_COPY } from "@/lib/data/facilities/copy";
import { useFacility } from "@/lib/hooks/use-facilities";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    facilityId: string | null;
    onClose: () => void;
}

const copy = FACILITY_EDITOR_COPY;

export default function FacilityEditor({ facilityId, onClose }: Props) {
    const detail = useFacility(facilityId);
    const loading = facilityId !== null && !detail.data;
    const title = facilityId === null ? copy.create : fillTemplate(copy.edit, { name: detail.data?.name ?? "" });
    const refresh = async () => (await detail.refetch()).data?.version ?? null;

    return (
        <Drawer isOpen onOpenChange={(open) => (open ? undefined : onClose())} title={title} side="right" width="md">
            {loading && detail.isError ? (
                <div className="p-4">
                    <SectionFailure label={title} failure={failureFrom(detail.error)} onRetry={() => void detail.refetch()} />
                </div>
            ) : null}
            {loading && !detail.isError ? (
                <div className="p-4">
                    <Skeleton lines={8} />
                </div>
            ) : null}
            {!loading ? <FacilityForm facility={detail.data ?? null} onClose={onClose} onRefresh={refresh} /> : null}
        </Drawer>
    );
}
