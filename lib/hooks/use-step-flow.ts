import type { UseQueryResult } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { ONBOARDING } from "@/lib/onboarding/constants";
import { finishedIn, firstOpenIn, positionOf, reachableIn, type StepDraft } from "@/lib/onboarding/steps";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

export interface FlowCopy<S extends string> {
    stepOf: string;
    saved: string;
    steps: Record<S, string>;
}

export function useStepFlow<S extends string, D extends StepDraft<S>>(query: UseQueryResult<D>, order: readonly S[], copy: FlowCopy<S>, initialStep: S | null, org: string | null) {
    const announce = useAnnounce();
    const [chosen, setChosen] = useState(initialStep);
    const [focusKey, setFocusKey] = useState(0);
    const data = query.data;
    const step = data ? (chosen && reachableIn(order, data, chosen) ? chosen : firstOpenIn(order, data)) : null;
    const finished = Boolean(data && !data.viewAs && finishedIn(order, data));

    useEffect(() => {
        if (!step) return;
        const search = queryString({ [ONBOARDING.stepParam]: step, [ONBOARDING.orgParam]: org ?? undefined });
        window.history.replaceState(null, "", `${window.location.pathname}${search}`);
    }, [step, org]);

    const go = (next: S) => {
        setChosen(next);
        setFocusKey((count) => count + 1);
        announce({ message: `${positionOf(copy.stepOf, order, next)}: ${copy.steps[next]}` });
    };

    const advance = (saved: S) => {
        announce({ message: fillTemplate(copy.saved, { step: copy.steps[saved] }) });
        const following = order[order.indexOf(saved) + 1];
        if (following) go(following);
    };

    const back = () => {
        const previous = step ? order[order.indexOf(step) - 1] : undefined;
        if (previous) go(previous);
    };

    return { query, data, step, finished, focusKey, go, advance, back };
}
