"use client";
import { useState } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import SearchField from "@/components/ui/search-field";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { useTicketActions } from "@/lib/hooks/use-ticket-actions";
import { fillTemplate } from "@/lib/utils/fill-template";
import { refusalText } from "@/lib/utils/refusal-text";

interface Props {
    reference: string;
}

const copy = SUPPORT_CONSOLE_COPY.requester;

export default function RequesterLookup({ reference }: Props) {
    const { link } = useTicketActions(reference);
    const announce = useAnnounce();
    const [query, setQuery] = useState("");
    const [problem, setProblem] = useState<string | null>(null);

    const find = () => {
        if (!query.trim()) return;
        setProblem(null);
        link.mutate(query.trim(), {
            onSuccess: (context) => announce({ message: fillTemplate(copy.linked, { name: context.user?.name ?? "", organisation: context.organisation?.name ?? "" }) }),
            onError: (error) => {
                const text = refusalText(error);
                setProblem(text);
                if (text) announce({ message: text });
            },
        });
    };

    return (
        <div className="flex flex-col gap-2">
            <p className="text-text-secondary text-xs">{copy.unmatched}</p>
            <div role="search" className="flex items-end gap-2">
                <SearchField label={copy.lookup} value={query} onChange={setQuery} onSubmit={find} size="sm" className="min-w-0 flex-1" />
                <Button tone="outline" size="sm" pending={link.isPending} pendingLabel={copy.looking} onPress={find}>
                    {copy.lookupAction}
                </Button>
            </div>
            {problem ? (
                <p role="alert" className="text-error text-xs">
                    {problem}
                </p>
            ) : null}
        </div>
    );
}
