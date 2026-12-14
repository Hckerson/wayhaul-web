"use client";
import { formatDistanceToNow } from "date-fns";
import { useEffect, useRef, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import HudCorners from "@/components/ui/hud-corners";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    mark: { savedAt: string | null; savedBy: string | null };
    title: string;
    position: string;
    focusKey: number;
    intro: string;
    readOnly: boolean;
    onSubmit: () => void;
    onBack?: () => void;
    pending?: boolean;
    submitLabel?: string;
    extra?: ReactNode;
    status?: ReactNode;
    children: ReactNode;
}

const copy = ONBOARDING_COPY;

export default function OnboardingStepFrame({ mark, title, position, focusKey, intro, readOnly, onSubmit, onBack, pending = false, submitLabel = copy.continue, extra, status, children }: Props) {
    const heading = useRef<HTMLHeadingElement>(null);

    useEffect(() => {
        if (focusKey > 0) heading.current?.focus();
    }, [focusKey]);

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (event.target !== event.currentTarget) return;
        event.stopPropagation();
        if (!pending && !readOnly) onSubmit();
    };

    const saved =
        mark.savedBy && mark.savedAt
            ? fillTemplate(copy.lastSaved, {
                  name: mark.savedBy,
                  time: formatDistanceToNow(new Date(mark.savedAt), {
                      addSuffix: true,
                  }),
              })
            : null;

    return (
        <form noValidate onSubmit={submit} aria-busy={pending || undefined} className="border-border-dark bg-background relative flex flex-col border">
            <HudCorners />
            <header className="border-border flex flex-col gap-1 border-b px-4 py-3">
                <p className="haulr-label text-text-muted">{position}</p>
                <h2 ref={heading} tabIndex={-1} className="text-text text-lg tracking-tight outline-none">
                    {title}
                </h2>
                <p className="text-text-secondary text-xs text-pretty">{intro}</p>
                {saved ? <p className="text-text-muted text-xs">{saved}</p> : null}
            </header>
            {status ? <div className="flex flex-col gap-2 px-4 pt-4">{status}</div> : null}
            <fieldset disabled={readOnly} className="flex min-w-0 flex-col gap-4 p-4">
                {readOnly ? <p className="text-text-muted text-xs">{copy.readOnly}</p> : null}
                {children}
            </fieldset>
            <footer className="border-border flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                {onBack ? (
                    <Button tone="quiet" icon={ArrowLeft} onPress={onBack}>
                        {copy.back}
                    </Button>
                ) : (
                    <span />
                )}
                <div className="flex flex-wrap items-center gap-2">
                    {extra}
                    {readOnly ? null : (
                        <Button type="submit" tone="ink" trailing={ArrowRight} pending={pending} pendingLabel={copy.saving}>
                            {submitLabel}
                        </Button>
                    )}
                </div>
            </footer>
        </form>
    );
}
