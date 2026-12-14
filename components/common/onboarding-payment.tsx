"use client";
import { useState } from "react";
import ProcessorFields from "@/components/common/processor-fields";
import Button from "@/components/ui/button";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { methodStatus } from "@/lib/billing/processor";
import { usePaymentSetup } from "@/lib/hooks/use-onboarding";
import type { PaymentMethodDto, ShipperOnboardingDto } from "@/lib/contract/schemas";
import { BILLING_COPY, PROCESSOR_COPY } from "@/lib/data/onboarding/step-copy";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    data: ShipperOnboardingDto;
    method: PaymentMethodDto | null;
    onMethod: (method: PaymentMethodDto | null) => void;
}

const METHOD_TYPES: ("card" | "ach")[] = ["card", "ach"];

export default function OnboardingPayment({ data, method, onMethod }: Props) {
    const announce = useAnnounce();
    const setup = usePaymentSetup(METHOD_TYPES);
    const [replacing, setReplacing] = useState(false);

    if (data.viewAs) return <p className="text-text-muted text-xs">{BILLING_COPY.viewAsPayment}</p>;

    if (method && !replacing) {
        const status = methodStatus(method.status);
        const text = fillTemplate(status === "verifying" ? PROCESSOR_COPY.verifying : PROCESSOR_COPY.verified, { label: method.label, last4: method.last4 });
        return (
            <div role="status" className="border-signal-success-edge bg-signal-success-wash flex flex-wrap items-center justify-between gap-3 border px-3 py-2.5 text-xs">
                <span className="text-text text-pretty">{text}</span>
                {data.readOnly ? null : (
                    <Button tone="quiet" size="sm" onPress={() => setReplacing(true)}>
                        {PROCESSOR_COPY.save}
                    </Button>
                )}
            </div>
        );
    }

    if (data.readOnly) return null;

    return (
        <div id="onboarding-billing-method" className="flex flex-col gap-2">
            <p className="haulr-label text-text-muted">{PROCESSOR_COPY.title}</p>
            <ProcessorFields
                setup={setup}
                onResult={(next) => {
                    setReplacing(false);
                    onMethod(next);
                    announce({
                        message: fillTemplate(methodStatus(next.status) === "verifying" ? PROCESSOR_COPY.verifying : PROCESSOR_COPY.verified, { label: next.label, last4: next.last4 }),
                    });
                }}
            />
        </div>
    );
}
