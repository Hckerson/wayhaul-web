"use client";
import SectionState from "@/components/common/section-state";
import VettingAuthority from "@/components/common/vetting-authority";
import VettingDecision from "@/components/common/vetting-decision";
import VettingDocuments from "@/components/common/vetting-documents";
import VettingHeader from "@/components/common/vetting-header";
import VettingHistory from "@/components/common/vetting-history";
import VettingSignals from "@/components/common/vetting-signals";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { useCarrierVetting } from "@/lib/hooks/use-compliance";
import type { Crumb } from "@/lib/types";

interface Props {
    carrierId: string;
    trail: readonly Crumb[];
}

export default function CarrierVetting({ carrierId, trail }: Props) {
    const query = useCarrierVetting(carrierId);

    return (
        <SectionState label={VETTING_COPY.loading} query={query}>
            {(vetting) => (
                <div className="flex flex-col gap-4">
                    <VettingHeader vetting={vetting} trail={trail} />
                    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
                        <div className="flex min-w-0 flex-col gap-4">
                            <VettingAuthority vetting={vetting} />
                            <VettingDocuments vetting={vetting} />
                            <VettingSignals vetting={vetting} />
                        </div>
                        <div className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-4">
                            <VettingDecision vetting={vetting} />
                            <VettingHistory carrierId={carrierId} />
                        </div>
                    </div>
                </div>
            )}
        </SectionState>
    );
}
