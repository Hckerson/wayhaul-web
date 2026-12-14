"use client";
import clsx from "clsx";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import { useSession } from "@/components/providers/session-provider";
import { NAV_COPY } from "@/lib/data/navigation";
import { currentEntry, navGroups, sideFor, sideOptions } from "@/lib/navigation/resolve";
import { LABEL_TEXT, FOCUS_RING } from "@/lib/ui/constants";

interface Props {
    compact?: boolean;
    onNavigate?: () => void;
}

const LINK = `${FOCUS_RING} smooth relative flex min-h-11 items-center gap-3 px-3 text-sm text-text-secondary hover:bg-background-muted hover:text-text aria-[current=page]:text-text aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2 aria-[current=page]:before:left-0 aria-[current=page]:before:w-0.5 aria-[current=page]:before:bg-accent`;

export default function WorkspaceNav({ compact = false, onNavigate }: Props) {
    const pathname = usePathname();
    const baseId = useId();
    const roles = useSession()?.roles ?? [];
    const side = sideFor(pathname, roles);
    const groups = navGroups(roles, side);
    const current = currentEntry(groups, pathname);
    const switches = sideOptions(roles, side);

    return (
        <nav aria-label={NAV_COPY.label} className="flex flex-col gap-4">
            {groups.map((group) => (
                <div role="group" key={group.id} aria-labelledby={`${baseId}-${group.id}`} className="flex flex-col gap-1">
                    <h2 id={`${baseId}-${group.id}`} className={clsx(LABEL_TEXT, "px-3 text-xs", compact && "sr-only")}>
                        {group.label}
                    </h2>
                    <ul className="flex flex-col">
                        {group.entries.map(({ id, href, label, icon: Icon }) => (
                            <li key={id}>
                                <Link href={href} aria-current={id === current ? "page" : undefined} title={compact ? label : undefined} onClick={onNavigate} className={clsx(LINK, compact && "justify-center px-0")}>
                                    <Icon aria-hidden className="size-4 shrink-0" />
                                    <span className={compact ? "sr-only" : "truncate"}>{label}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
            {switches.length > 0 ? (
                <div role="group" aria-labelledby={`${baseId}-switch`} className="border-border flex flex-col gap-1 border-t pt-3">
                    <h2 id={`${baseId}-switch`} className={clsx(LABEL_TEXT, "px-3 text-xs", compact && "sr-only")}>
                        {NAV_COPY.switchSide}
                    </h2>
                    <ul className="flex flex-col">
                        {switches.map((option) => (
                            <li key={option.side}>
                                <Link href={option.href} onClick={onNavigate} title={compact ? option.label : undefined} className={clsx(LINK, compact && "justify-center px-0 text-xs")}>
                                    {compact ? <span aria-hidden>{option.label.slice(0, 1)}</span> : null}
                                    <span className={compact ? "sr-only" : undefined}>{option.label}</span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </nav>
    );
}
