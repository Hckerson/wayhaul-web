import clsx from "clsx";
import type { ReactNode } from "react";
import Link from "next/link";
import AttentionDue from "@/components/common/attention-due";
import { attentionHref } from "@/lib/attention/view";
import type { AttentionItemDto } from "@/lib/contract/schemas";
import { ATTENTION_COPY } from "@/lib/data/attention/copy";
import { RECORD_LINK } from "@/lib/ui/constants";

interface Props {
    item: AttentionItemDto;
    action?: ReactNode;
}

export default function AttentionItem({ item, action }: Props) {
    const href = attentionHref(item);

    return (
        <div className="grid gap-x-4 gap-y-2 py-3 sm:grid-cols-[1fr_auto] sm:items-start">
            <div className="flex min-w-0 flex-col gap-1">
                <p className="haulr-label text-text-muted">{ATTENTION_COPY.types[item.type]}</p>
                {href ? (
                    <Link href={href} className={clsx(RECORD_LINK, "self-start text-sm")}>
                        {item.subjectLabel}
                    </Link>
                ) : (
                    <p className="text-text font-mono text-sm">{item.subjectLabel}</p>
                )}
                <p className="text-text-secondary text-xs text-pretty">{item.reason}</p>
            </div>
            <div className="flex flex-col gap-2 sm:items-end">
                {item.deadline ? <AttentionDue deadline={item.deadline} timeZone={item.timeZone} /> : null}
                {action}
            </div>
        </div>
    );
}
