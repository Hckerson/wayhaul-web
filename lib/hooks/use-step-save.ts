import { useState } from "react";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import type { StepConflict } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";

export function useStepSave(flow: { query: { refetch: () => unknown } }, step: string) {
    const [conflict, setConflict] = useState<StepConflict | null>(null);
    const [error, setError] = useState<string | null>(null);

    const fail = (cause: unknown) => {
        const failure = failureFrom(cause);
        if (failure?.errorClass === "precondition") {
            setConflict({ step, changedBy: failure.changedBy ?? null, changedAt: failure.changedAt ?? null });
            void flow.query.refetch();
            return;
        }
        setError(failure ? errorMessage(failure) : ONBOARDING_COPY.errors.save);
    };

    const begin = () => setError(null);
    const settle = () => setConflict(null);

    return { conflict, error, fail, begin, settle };
}
