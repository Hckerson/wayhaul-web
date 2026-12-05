"use client";
import { useState } from "react";
import { Add } from "@carbon/icons-react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import Combobox from "@/components/ui/combobox";
import { PREFERRED_COPY } from "@/lib/data/tenders/copy";
import { useCarrierSearch, usePreferredActions } from "@/lib/hooks/use-preferred-carriers";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

const copy = PREFERRED_COPY.add;

export default function PreferredAdd() {
    const [query, setQuery] = useState("");
    const [chosen, setChosen] = useState<string | null>(null);
    const search = useCarrierSearch(query);
    const { add } = usePreferredActions();
    const announce = useAnnounce();
    const matches = search.data ?? [];
    const options = matches.map((match) => ({
        value: match.carrier.id,
        label: match.carrier.name,
        detail: match.ineligibleReason ?? undefined,
        disabledReason: match.preferred ? copy.already : undefined,
    }));
    const failure = failureFrom(add.error);

    const submit = () => {
        const name = matches.find((match) => match.carrier.id === chosen)?.carrier.name ?? "";
        if (!chosen) return;
        add.mutate(chosen, {
            onSuccess: () => {
                announce({ message: fillTemplate(copy.added, { name }) });
                setChosen(null);
                setQuery("");
            },
        });
    };

    return (
        <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-end gap-2">
                <div className="w-full sm:w-72">
                    <Combobox
                        label={copy.label}
                        options={options}
                        value={chosen}
                        onChange={setChosen}
                        inputValue={query}
                        onInputChange={setQuery}
                        filter={false}
                        loading={search.isFetching}
                        placeholder={copy.placeholder}
                    />
                </div>
                <Button size="md" icon={Add} pending={add.isPending} disabledReason={chosen ? undefined : copy.placeholder} onPress={submit}>
                    {copy.action}
                </Button>
            </div>
            {failure ? <p className="text-error text-xs">{errorMessage(failure)}</p> : null}
        </div>
    );
}
