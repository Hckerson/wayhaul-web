"use client";
import { nanoid } from "nanoid";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { Attachment, Close, Send } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import IconButton from "@/components/ui/icon-button";
import TextArea from "@/components/ui/text-area";
import type { MessageAttachmentDto } from "@/lib/contract/schemas";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { DOCUMENT_CONTENT_TYPES } from "@/lib/loads/constants";
import { useAttachmentUpload } from "@/lib/hooks/use-messages";
import { MESSAGE_MAX_LENGTH, MESSAGING } from "@/lib/messaging/constants";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    threadId: string;
    subject: string;
    audience: string;
    text: string;
    onText: (text: string) => void;
    onSend: (body: string, attachments: readonly MessageAttachmentDto[]) => void;
}

type Picked = { key: string; name: string } & ({ state: "uploading" } | { state: "ready"; attachment: MessageAttachmentDto } | { state: "failed"; problem: string });

const { composer: copy } = MESSAGING_COPY;
const NEAR_LIMIT = 400;

export default function MessageComposer({ threadId, subject, audience, text, onText, onSend }: Props) {
    const fieldId = useId();
    const picker = useRef<HTMLInputElement>(null);
    const upload = useAttachmentUpload(threadId);
    const [picked, setPicked] = useState<Picked[]>([]);
    const left = MESSAGE_MAX_LENGTH - text.trim().length;
    const ready = picked.flatMap((item) => (item.state === "ready" ? [item.attachment] : []));
    const uploading = picked.some((item) => item.state === "uploading");
    const problem = left < 0 ? copy.tooLong : picked.length > MESSAGING.attachmentsMax ? copy.tooMany : null;
    const sendable = (text.trim().length > 0 || ready.length > 0) && !uploading && problem === null;

    const settle = (key: string, next: Picked) => setPicked((current) => current.map((item) => (item.key === key ? next : item)));

    const attach = (files: FileList | null) => {
        [...(files ?? [])].forEach((file) => {
            const key = nanoid();
            setPicked((current) => [...current, { key, name: file.name, state: "uploading" }]);
            void upload
                .mutateAsync(file)
                .then((attachment) => settle(key, { key, name: file.name, state: "ready", attachment }))
                .catch((error: unknown) => {
                    const template = failureFrom(error)?.errorClass === "validation" ? copy.badType : copy.uploadFailed;
                    settle(key, { key, name: file.name, state: "failed", problem: fillTemplate(template, { name: file.name }) });
                });
        });
        if (picker.current) picker.current.value = "";
    };

    const send = () => {
        if (!sendable) return;
        onSend(text.trim(), ready);
        setPicked([]);
    };

    const shortcut = (event: KeyboardEvent<HTMLTextAreaElement>) => {
        if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey)) return;
        event.preventDefault();
        send();
    };

    return (
        <div className="border-border flex flex-col gap-2 border-t pt-3">
            {picked.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                    {picked.map((item) => (
                        <li key={item.key} className="border-border flex items-center gap-1.5 border py-1 pr-1 pl-2 text-xs">
                            <span className={item.state === "failed" ? "text-error" : "text-text-secondary"}>
                                {item.state === "uploading" ? fillTemplate(copy.attaching, { name: item.name }) : item.state === "failed" ? item.problem : item.name}
                            </span>
                            <IconButton label={fillTemplate(copy.remove, { name: item.name })} icon={Close} size="sm" onPress={() => setPicked((current) => current.filter((entry) => entry.key !== item.key))} />
                        </li>
                    ))}
                </ul>
            ) : null}
            <label htmlFor={fieldId} className="sr-only">
                {fillTemplate(copy.label, { subject })}
            </label>
            <TextArea
                id={fieldId}
                value={text}
                onChange={(event) => onText(event.target.value)}
                onKeyDown={shortcut}
                placeholder={copy.placeholder}
                invalid={left < 0}
                aria-describedby={`${fieldId}-hint`}
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p id={`${fieldId}-hint`} className={left < 0 ? "text-error text-xs" : "text-text-muted text-xs"}>
                    {problem ?? audience}
                    {left <= NEAR_LIMIT && left >= 0 ? ` · ${fillTemplate(copy.remaining, { count: left.toLocaleString() })}` : ""}
                    <span className="hidden sm:inline">{` · ${copy.shortcut}`}</span>
                </p>
                <div className="flex items-center gap-2">
                    <input ref={picker} type="file" multiple accept={DOCUMENT_CONTENT_TYPES.join(",")} className="sr-only" tabIndex={-1} aria-hidden onChange={(event) => attach(event.target.files)} />
                    <IconButton label={copy.attach} icon={Attachment} tone="ghost" onPress={() => picker.current?.click()} />
                    <Button tone="ink" size="sm" icon={Send} isDisabled={!sendable} onPress={send}>
                        {copy.send}
                    </Button>
                </div>
            </div>
        </div>
    );
}
