"use client";
import dynamic from "next/dynamic";
import { useEffect, useEffectEvent, useState } from "react";
import Button from "@/components/ui/button";
import Skeleton from "@/components/ui/skeleton";
import { methodStatus, PROCESSOR } from "@/lib/billing/processor";
import type { PaymentMethodDto, SetupSessionDto } from "@/lib/contract/schemas";
import type { ProcessorSetup } from "@/lib/types";
import { PROCESSOR_COPY } from "@/lib/data/onboarding/step-copy";
import { failureFrom } from "@/lib/utils/action-result";

const ProcessorStandIn = dynamic(() => import("@/components/common/processor-stand-in"), { ssr: false, loading: () => <Skeleton lines={4} /> });

interface Props {
    setup: ProcessorSetup;
    onResult: (method: PaymentMethodDto) => void;
    onOpenError?: (cause: unknown, retry: () => void) => boolean;
}

const copy = PROCESSOR_COPY;

export default function ProcessorFields({ setup, onResult, onOpenError }: Props) {
    const { open, attach } = setup;
    const [session, setSession] = useState<SetupSessionDto | null>(null);
    const [problem, setProblem] = useState<string | null>(null);

    const start = () => {
        setSession(null);
        open.mutate(undefined, {
            onSuccess: setSession,
            onError: (cause) => {
                if (!onOpenError?.(cause, start)) setProblem(copy.unavailable);
            },
        });
    };

    const opening = useEffectEvent(start);

    useEffect(() => {
        if (PROCESSOR.standIn) opening();
    }, []);

    const confirm = (processorMethodId: string) => {
        if (!session) return;
        setProblem(null);
        attach.mutate(
            { setupId: session.id, processorMethodId },
            {
                onSuccess: (method) => {
                    if (methodStatus(method.status) === "failed") {
                        setProblem(copy.failed);
                        start();
                        return;
                    }
                    onResult(method);
                },
                onError: (cause) => {
                    setProblem(failureFrom(cause)?.errorClass === "unavailable" ? copy.unavailable : copy.failed);
                    start();
                },
            },
        );
    };

    if (!PROCESSOR.standIn) return <p className="text-text-muted text-xs">{copy.offline}</p>;

    return (
        <div className="flex flex-col gap-3">
            <p className="text-text-secondary text-xs text-pretty">{copy.intro}</p>
            {problem ? (
                <div role="alert" className="border-signal-danger-edge bg-signal-danger-wash flex flex-wrap items-center justify-between gap-3 border px-3 py-2.5 text-xs">
                    <span className="text-text">{problem}</span>
                    {session ? null : (
                        <Button
                            tone="outline"
                            size="sm"
                            onPress={() => {
                                setProblem(null);
                                start();
                            }}
                        >
                            {copy.retry}
                        </Button>
                    )}
                </div>
            ) : null}
            {session ? (
                <ProcessorStandIn key={session.id} methodTypes={session.methodTypes} payout={session.processor === "triumph"} pending={attach.isPending} onConfirm={confirm} />
            ) : open.isPending ? (
                <p role="status" className="text-text-muted text-xs">
                    {copy.opening}
                </p>
            ) : null}
        </div>
    );
}
