"use client";
import { useEffect, useRef } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { useSession } from "@/components/providers/session-provider";
import Button from "@/components/ui/button";
import Countdown from "@/components/ui/countdown";
import { TIME_MS } from "@/lib/constants";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { useNow } from "@/lib/hooks/use-now";
import { useEndViewAs, useViewAsState } from "@/lib/hooks/use-view-as-session";
import { VIEW_AS } from "@/lib/support/constants";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

const { bar: copy, viewAs } = SUPPORT_CONSOLE_COPY;
const SECONDS_PER_MINUTE = 60;

export default function ViewAsBar() {
    const session = useSession()?.viewAs ?? null;
    const announce = useAnnounce();
    const now = useNow();
    const state = useViewAsState(session !== null);
    const end = useEndViewAs(session?.ticket ?? "");
    const announced = useRef(false);
    const warned = useRef(false);
    const minutes = session && now !== null ? Math.max(0, Math.ceil((session.expiresAt - now) / TIME_MS.minute)) : null;
    const ended = failureFrom(state.error)?.errorClass === "conflict";
    const { mutate, isPending } = end;

    useEffect(() => {
        if (!session || minutes === null || announced.current) return;
        announced.current = true;
        announce({ message: fillTemplate(copy.announce, { member: session.member, organisation: session.organisation, mode: viewAs.modes[session.mode], minutes: String(minutes) }) });
    }, [session, minutes, announce]);
    useEffect(() => {
        if (minutes === null || minutes > VIEW_AS.warnMinutes || warned.current) return;
        warned.current = true;
        announce({ message: fillTemplate(copy.warning, { minutes: String(minutes) }) });
    }, [minutes, announce]);
    const closing = useRef(false);
    useEffect(() => {
        if (!ended || closing.current) return;
        closing.current = true;
        mutate("ended");
    }, [ended, mutate]);

    if (!session) return null;

    return (
        <section aria-label={copy.label} className="border-signal-warning bg-background-muted border-t-2">
            <div className="haulr-shell flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-sm">
                <p className="text-text font-medium">{fillTemplate(copy.summary, { member: session.member, organisation: session.organisation, mode: viewAs.modes[session.mode] })}</p>
                <p className="text-text-muted text-xs">{fillTemplate(copy.by, { agent: session.agent, ticket: session.ticket })}</p>
                <span className="text-text-secondary inline-flex items-center gap-1.5 text-xs">
                    {copy.remaining}
                    <Countdown deadline={session.expiresAt} format="words" warnAt={VIEW_AS.warnMinutes * SECONDS_PER_MINUTE} label={copy.remaining} onExpire={() => mutate("expired")} />
                </span>
                <Button tone="ink" size="sm" className="ml-auto" pending={isPending} pendingLabel={copy.ending} onPress={() => mutate("ended")}>
                    {copy.end}
                </Button>
                <p className="text-text-muted w-full text-xs">{copy.blocked}</p>
            </div>
        </section>
    );
}
