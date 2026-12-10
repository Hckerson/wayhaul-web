"use client";
import { Download } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import type { AmendmentDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY as copy } from "@/lib/data/loads/amendment-copy";
import { useDocumentDownload } from "@/lib/hooks/use-documents";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    amendment: AmendmentDto;
}

export default function AmendmentGoverning({ amendment }: Props) {
    const download = useDocumentDownload();
    const { governingVersion, proposedVersion, rateConfirmationId, status } = amendment;
    const version = String(governingVersion);
    const undecided = status === "open" || status === "pendingApproval";

    return (
        <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-text-secondary text-xs">
                    {undecided ? fillTemplate(copy.governing, { version, proposed: String(proposedVersion) }) : fillTemplate(copy.governingSettled, { version })}
                </p>
                {rateConfirmationId ? (
                    <Button
                        tone="quiet"
                        size="sm"
                        icon={Download}
                        pending={download.isPending}
                        onPress={() => download.mutate(rateConfirmationId, { onSuccess: ({ url }) => window.location.assign(url) })}
                    >
                        {fillTemplate(copy.download, { version })}
                    </Button>
                ) : null}
            </div>
            {download.isError ? (
                <p role="alert" className="text-error text-xs">
                    {copy.downloadFailed}
                </p>
            ) : null}
        </div>
    );
}
