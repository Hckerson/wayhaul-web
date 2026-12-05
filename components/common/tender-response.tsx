"use client";
import { useState } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import Button from "@/components/ui/button";
import ButtonLink from "@/components/ui/button-link";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { appRoutes } from "@/lib/app-routes";
import { TENDER_COPY } from "@/lib/data/tenders/copy";
import { useTenderActions } from "@/lib/hooks/use-tenders";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";

interface Props {
    loadId: string;
}

const copy = TENDER_COPY.response;

export default function TenderResponse({ loadId }: Props) {
    const { decline } = useTenderActions(loadId);
    const announce = useAnnounce();
    const [asking, setAsking] = useState(false);
    const failure = failureFrom(decline.error);

    return (
        <span className="flex flex-wrap items-center gap-2 sm:justify-end">
            <ButtonLink href={appRoutes.bookLoad(loadId)} tone="ink" size="sm">
                {copy.accept}
            </ButtonLink>
            <Button tone="outline" size="sm" onPress={() => setAsking(true)}>
                {copy.decline}
            </Button>
            <ConfirmDialog
                isOpen={asking}
                onOpenChange={setAsking}
                title={copy.title}
                consequence={copy.body}
                confirmLabel={copy.confirm}
                cancelLabel={copy.cancel}
                destructive
                pending={decline.isPending}
                error={failure ? errorMessage(failure) : undefined}
                onConfirm={() =>
                    decline.mutate(null, {
                        onSuccess: () => {
                            setAsking(false);
                            announce({ message: copy.declined });
                        },
                    })
                }
            />
        </span>
    );
}
