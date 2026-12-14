"use client";
import { useState } from "react";
import CarrierAgreementSign from "@/components/common/carrier-agreement-sign";
import CarrierDocumentRow from "@/components/common/carrier-document-row";
import CompanyDocumentUpload from "@/components/common/company-document-upload";
import OnboardingConflict from "@/components/common/onboarding-conflict";
import OnboardingStepFrame from "@/components/common/onboarding-step-frame";
import { useSession } from "@/components/providers/session-provider";
import Skeleton from "@/components/ui/skeleton";
import { frameOf } from "@/lib/carrier-onboarding/view";
import type { CarrierOnboardingDto, CompanyDocumentRequirementDto } from "@/lib/contract/schemas";
import { DOCUMENT_STEP_COPY } from "@/lib/data/carrier-onboarding/step-copy";
import type { CarrierFlow } from "@/lib/hooks/use-carrier-flow";
import { useCarrierSteps } from "@/lib/hooks/use-carrier-onboarding";
import { useOnline } from "@/lib/hooks/use-online";
import { useCompanyDocuments } from "@/lib/hooks/use-org-documents";
import { useStepSave } from "@/lib/hooks/use-step-save";
import { useUploadReplay } from "@/lib/hooks/use-upload-replay";

interface Props {
    flow: CarrierFlow;
    data: CarrierOnboardingDto;
}

const copy = DOCUMENT_STEP_COPY;
const UPLOADED: readonly CompanyDocumentRequirementDto["status"][] = ["pending", "current", "expiring"];

export default function CarrierDocumentsStep({ flow, data }: Props) {
    const user = useSession();
    const documents = useCompanyDocuments();
    const replay = useUploadReplay(data.viewAs ? null : (user?.id ?? null), data.organisation.id);
    const online = useOnline();
    const steps = useCarrierSteps();
    const save = useStepSave(flow, "documents");
    const [uploading, setUploading] = useState<CompanyDocumentRequirementDto | null>(null);
    const [blocked, setBlocked] = useState(false);
    const required = (documents.data?.items ?? []).filter((item) => item.type !== "carrierAgreement");
    const ready = required.every((item) => UPLOADED.includes(item.status)) && data.agreement !== null;

    const submit = (version = data.version) => {
        if (!ready) return setBlocked(true);
        setBlocked(false);
        save.begin();
        steps.documents.mutate(
            { version },
            {
                onSuccess: () => {
                    save.settle();
                    flow.advance("documents");
                },
                onError: save.fail,
            },
        );
    };

    return (
        <OnboardingStepFrame
            {...frameOf(flow, data, "documents")}
            intro={copy.intro}
            onSubmit={() => submit()}
            pending={steps.documents.isPending}
            status={
                <>
                    {blocked && !ready ? (
                        <p role="alert" className="text-signal-danger text-xs">
                            {copy.continueBlocked}
                        </p>
                    ) : null}
                    {save.conflict ? <OnboardingConflict conflict={save.conflict} rows={[]} pending={steps.documents.isPending} onUseTheirs={save.settle} onKeepMine={() => submit(data.version)} /> : null}
                    {save.error ? (
                        <p role="alert" className="text-signal-danger text-xs">
                            {save.error}
                        </p>
                    ) : null}
                </>
            }
        >
            <section aria-label={copy.required}>
                {documents.isPending ? (
                    <Skeleton lines={4} />
                ) : (
                    <ul className="border-border flex flex-col border-t">
                        {required.map((requirement) => (
                            <CarrierDocumentRow
                                key={requirement.type}
                                requirement={requirement}
                                queued={replay.entries.filter((entry) => entry.request.type === requirement.type)}
                                online={online}
                                readOnly={data.readOnly}
                                onUpload={() => setUploading(requirement)}
                                onDiscard={(id) => void replay.discard(id)}
                            />
                        ))}
                    </ul>
                )}
            </section>
            {(data.viewAs || data.readOnly) && !data.agreement ? null : <CarrierAgreementSign data={data} onSigned={() => setBlocked(false)} />}
            {uploading ? (
                <CompanyDocumentUpload requirement={uploading} onClose={() => setUploading(null)} onOffline={uploading.type === "insuranceCertificate" ? (pending) => void replay.queue(pending) : undefined} />
            ) : null}
        </OnboardingStepFrame>
    );
}
