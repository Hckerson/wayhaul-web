"use client";
import clsx from "clsx";
import MessageAttachment from "@/components/common/message-attachment";
import Button from "@/components/ui/button";
import type { MessageAttachmentDto, MessageDto } from "@/lib/contract/schemas";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { listNames, messageTime } from "@/lib/messaging/view";
import { fillTemplate } from "@/lib/utils/fill-template";

type Delivery = { state: "sent"; seenBy: readonly string[] } | { state: "sending" } | { state: "failed"; reason: string | null; onRetry: () => void; onDiscard: () => void };

interface Props {
    author: Pick<MessageDto, "authorName" | "authorRole" | "authorOrganisation"> | null;
    body: string;
    attachments: readonly MessageAttachmentDto[];
    sentAt: string | null;
    now: number | null;
    delivery: Delivery | null;
    internal?: boolean;
}

const { conversation: copy } = MESSAGING_COPY;

export default function MessageItem({ author, body, attachments, sentAt, now, delivery, internal = false }: Props) {
    const mine = author === null;
    const failed = delivery?.state === "failed";

    return (
        <article className={clsx("flex max-w-[min(36rem,92%)] flex-col gap-1.5", mine ? "items-end self-end" : "self-start")}>
            <header className="text-text-muted flex flex-wrap items-baseline gap-x-2 text-xs">
                <span className="text-text font-medium">{author ? author.authorName : copy.you}</span>
                {author ? <span>{`${copy.roles[author.authorRole]} · ${author.authorOrganisation}`}</span> : null}
                {sentAt ? <time dateTime={sentAt}>{messageTime(sentAt, now)}</time> : null}
                {internal ? <span className="text-signal-warning">{copy.internal}</span> : null}
            </header>
            <div
                className={clsx(
                    "flex flex-col gap-2 px-3 py-2 text-sm",
                    mine ? "bg-background-muted" : "border-border border-l-2",
                    internal && "border-signal-warning border-l-2 border-dashed",
                    failed && "border-error border-l-2",
                    delivery?.state === "sending" && "opacity-70",
                )}
            >
                {body ? <p className="text-text break-words whitespace-pre-wrap">{body}</p> : null}
                {attachments.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                        {attachments.map((attachment) => (
                            <MessageAttachment key={attachment.id} attachment={attachment} downloadable={delivery?.state !== "failed" && delivery?.state !== "sending"} />
                        ))}
                    </div>
                ) : null}
            </div>
            {delivery ? (
                <p className={clsx("flex flex-wrap items-center gap-x-3 text-xs", failed ? "text-error" : "text-text-muted")}>
                    {delivery.state === "sent" ? (delivery.seenBy.length > 0 ? fillTemplate(copy.seen, { names: listNames(delivery.seenBy) }) : copy.states.sent) : null}
                    {delivery.state === "sending" ? copy.states.sending : null}
                    {delivery.state === "failed" ? (
                        <>
                            <span>{delivery.reason ? `${copy.states.failed}. ${delivery.reason}` : copy.states.failed}</span>
                            <Button tone="link" size="inline" onPress={delivery.onRetry}>
                                {copy.retrySend}
                            </Button>
                            <Button tone="link" size="inline" onPress={delivery.onDiscard}>
                                {copy.discard}
                            </Button>
                        </>
                    ) : null}
                </p>
            ) : null}
        </article>
    );
}
