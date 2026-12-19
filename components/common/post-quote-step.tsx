"use client";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Renew } from "@carbon/icons-react";
import CustomQuote from "@/components/common/custom-quote";
import PostProblemNotice from "@/components/common/post-problem-notice";
import PostQuotePanel from "@/components/common/post-quote-panel";
import PostStepFrame from "@/components/common/post-step-frame";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import ProgressLine from "@/components/ui/progress-line";
import { POST_COPY } from "@/lib/data/loads/post-copy";
import { QUOTE_COPY } from "@/lib/data/loads/post-quote-copy";
import { ERROR_COPY, LOADING_ANNOUNCE_MS, LOADING_SLOW_MS } from "@/lib/errors/constants";
import type { PostFlow } from "@/lib/hooks/use-post-flow";
import { useQuote } from "@/lib/hooks/use-post-load";
import { useQuoteRequests } from "@/lib/hooks/use-quote-requests";
import { customQuoteOf, reasonFor, unpricedReason } from "@/lib/loads/custom-quote";
import { useSlow } from "@/lib/hooks/use-slow";
import { quoteProblem } from "@/lib/loads/post-failures";
import { POSTING } from "@/lib/loads/posting";
import type { PostFix, PostProblem, QuoteRequestReason } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    flow: PostFlow;
    live: boolean;
    custom: boolean;
}

export default function PostQuoteStep({ flow, live, custom }: Props) {
    const { draft } = flow;
    const quoting = useQuote();
    const announce = useAnnounce();
    const [problem, setProblem] = useState<PostProblem | null>(null);
    const [previousCents, setPreviousCents] = useState<number | null>(() => (draft.quote && !live ? draft.quote.price.totalCents : null));
    const [unpriced, setUnpriced] = useState<QuoteRequestReason | null>(null);
    const operationsPriced = customQuoteOf(useQuoteRequests(draft.draftId).data, draft.quote) !== null;
    const asked = useRef(false);
    const pending = quoting.isPending;
    const announced = useSlow(pending, LOADING_ANNOUNCE_MS);
    const slow = useSlow(pending, LOADING_SLOW_MS);
    const timedOut = useSlow(pending, POSTING.quoteTimeoutMs);

    const fetchQuote = () => {
        if (!draft.draftId) return;
        quoting.mutate(
            { draftId: draft.draftId, version: draft.version },
            {
                onSuccess: (quote) => {
                    flow.dispatch({ type: "quoted", quote });
                    announce({ message: fillTemplate(QUOTE_COPY.announce.arrived, { amount: formatMoney(quote.price.totalCents, quote.price.currency) }) });
                },
                onError: (error) => {
                    flow.watch(error);
                    setProblem(quoteProblem(error, draft.lane, new Date().getTime()));
                    setUnpriced(unpricedReason(error, draft.lane, new Date().getTime()));
                },
            },
        );
    };

    const request = () => {
        if (!draft.draftId) return;
        setProblem(null);
        setUnpriced(null);
        if (draft.quote) setPreviousCents(draft.quote.price.totalCents);
        fetchQuote();
    };

    const fix = (next: Exclude<PostFix, "onboarding">) => (next === "lane" ? flow.go("lane") : request());

    const onOpen = useEffectEvent(fetchQuote);

    useEffect(() => {
        if (asked.current) return;
        asked.current = true;
        if (!draft.quote || !live) onOpen();
    }, [draft.quote, live]);

    const waiting = pending && !draft.quote;
    const progress = timedOut ? null : slow ? QUOTE_COPY.slow : announced ? QUOTE_COPY.getting : "";

    return (
        <PostStepFrame
            step="quote"
            focus={flow.moved}
            intro={QUOTE_COPY.intro}
            onSubmit={() => flow.go("review")}
            onBack={() => flow.go("freight")}
            submitReason={live && !pending ? undefined : POST_COPY.locked.review}
        >
            {!draft.draftId ? <p className="text-text-secondary text-sm">{fillTemplate(QUOTE_COPY.empty, { step: POST_COPY.steps.lane.toLowerCase() })}</p> : null}
            {waiting && progress !== null ? (
                <div className="flex flex-col gap-2">
                    <ProgressLine className="bg-border" />
                    <p aria-live="polite" className="text-text-muted text-xs empty:hidden">
                        {progress}
                    </p>
                </div>
            ) : null}
            {timedOut ? <PostProblemNotice problem={{ text: ERROR_COPY.timeout, fix: "retry" }} onFix={fix} /> : null}
            {problem && !pending ? <PostProblemNotice problem={problem} onFix={fix} /> : null}
            {draft.quote ? (
                <>
                    <PostQuotePanel quote={draft.quote} live={live} previousCents={previousCents} />
                    {operationsPriced ? null : (
                        <Button tone="outline" size="sm" icon={Renew} pending={pending} pendingLabel={QUOTE_COPY.requoting} onPress={request} className="self-start">
                            {QUOTE_COPY.requote}
                        </Button>
                    )}
                </>
            ) : null}
            {draft.draftId && !pending ? (
                <CustomQuote
                    draftId={draft.draftId}
                    version={draft.version}
                    quote={draft.quote}
                    reason={reasonFor(draft.quote, unpriced)}
                    intent={custom}
                    onPriced={(quote) => flow.dispatch({ type: "quoted", quote })}
                />
            ) : null}
        </PostStepFrame>
    );
}
