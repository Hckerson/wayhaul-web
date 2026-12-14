import { nanoid } from "nanoid";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { ExceptionDto } from "@/lib/contract/schemas";
import { EXCEPTION_ACTION_COPY } from "@/lib/data/ops/exception-action-copy";
import { useException, useExceptionActions, useExceptions, usePrefetchException } from "@/lib/hooks/use-exceptions";
import { exceptionName, exceptionQuery, exceptionSearch, nextException } from "@/lib/ops/exceptions";
import type { ExceptionAction, ExceptionFilters, ExceptionReason } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

const { ownership, actions: actionCopy, resolve: resolveCopy } = EXCEPTION_ACTION_COPY;

const problemOf = (error: unknown, current: ExceptionDto | null, conflict: string) => {
    const failure = failureFrom(error);
    if (!failure) return null;
    if (failure.errorClass === "precondition") return ownership.stale;
    if (failure.errorClass === "forbidden") return ownership.notOwner;
    if (failure.errorClass === "not-found") return resolveCopy.empty;
    if (failure.errorClass === "conflict") return fillTemplate(conflict, { name: current?.owner?.name ?? "" });
    return failure.errorClass === "server" ? actionCopy.failed : errorMessage(failure);
};

export const useExceptionDesk = (initial: { filters: ExceptionFilters; exception: string | null }) => {
    const pathname = usePathname();
    const announce = useAnnounce();
    const prefetch = usePrefetchException();
    const [filters, setFilters] = useState(initial.filters);
    const [selected, setSelected] = useState(initial.exception);
    const [key, setKey] = useState(() => nanoid());
    const queue = useExceptions(exceptionQuery(filters));
    const detail = useException(selected);
    const actions = useExceptionActions(selected ?? "");
    const current = detail.data ?? null;
    const items = queue.data ?? [];
    const upcoming = nextException(items, selected);
    const back = `${pathname}${exceptionSearch(filters, selected)}`;
    const missing = detail.isError && failureFrom(detail.error)?.errorClass === "not-found";
    const first = items[0]?.id ?? null;

    useEffect(() => {
        window.history.replaceState(null, "", back);
    }, [back]);
    useEffect(() => {
        if (selected === null && first !== null) setSelected(first);
    }, [selected, first]);
    useEffect(() => {
        if (current && upcoming) prefetch(upcoming.id);
    }, [current, upcoming, prefetch]);

    const reset = () => [actions.claim, actions.release, actions.handOff, actions.act, actions.resolve].forEach((mutation) => mutation.reset());
    const select = (exceptionId: string | null) => {
        setSelected(exceptionId);
        setKey(nanoid());
        reset();
    };
    const say = (template: string, exception: ExceptionDto, extra: Record<string, string> = {}) =>
        announce({ message: fillTemplate(template, { type: exceptionName(exception), load: exception.loadId, ...extra }) });

    const claim = () => {
        if (current && !current.owner) actions.claim.mutate(current, { onSuccess: (exception) => say(ownership.claimed, exception) });
    };
    const release = () => {
        if (current?.owner?.mine) actions.release.mutate(current, { onSuccess: (exception) => say(ownership.released, exception) });
    };
    const handOff = (agentId: string, note: string) => {
        if (current) actions.handOff.mutate({ version: current.version, agentId, note }, { onSuccess: (exception) => say(ownership.handedOff, exception, { name: exception.owner?.name ?? "" }) });
    };
    const act = (action: ExceptionAction, note: string, chargeTonu: boolean) => {
        if (current)
            actions.act.mutate(
                { version: current.version, action, note: note || undefined, chargeTonu, idempotencyKey: key },
                {
                    onSuccess: (exception) => {
                        setKey(nanoid());
                        say(actionCopy.done, exception, { action: actionCopy.names[action] });
                    },
                },
            );
    };
    const resolve = (reasonCode: ExceptionReason, note: string) => {
        if (!current) return;
        actions.resolve.mutate(
            { version: current.version, reasonCode, note: note || undefined, idempotencyKey: key },
            {
                onSuccess: (exception) => {
                    const next = upcoming ? fillTemplate(resolveCopy.next, { type: exceptionName(upcoming), load: upcoming.loadId }) : resolveCopy.empty;
                    say(resolveCopy.resolved, exception, { next });
                    select(upcoming?.id ?? null);
                },
            },
        );
    };
    const claimNext = () =>
        actions.claimNext.mutate(undefined, {
            onSuccess: (exception) => {
                select(exception.id);
                say(ownership.claimed, exception);
            },
        });
    const changeFilters = (next: ExceptionFilters) => {
        setFilters(next);
        select(null);
    };

    const ownershipError = [actions.claim, actions.release, actions.handOff, actions.claimNext].find((mutation) => mutation.isError)?.error;
    return {
        queue,
        detail,
        actions,
        current,
        filters,
        selected,
        missing,
        back,
        select,
        changeFilters,
        claim,
        release,
        handOff,
        act,
        resolve,
        claimNext,
        problems: {
            ownership: ownershipError ? problemOf(ownershipError, current, ownership.conflict) : null,
            act: actions.act.isError ? problemOf(actions.act.error, current, actionCopy.moved) : null,
            resolve: actions.resolve.isError ? (failureFrom(actions.resolve.error)?.errorClass === "validation" ? resolveCopy.reasonMissing : problemOf(actions.resolve.error, current, actionCopy.moved)) : null,
        },
    };
};
