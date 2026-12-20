"use client";
import { useState } from "react";
import Link from "next/link";
import DocumentPreview from "@/components/common/document-preview";
import Button from "@/components/ui/button";
import StatusLabel from "@/components/ui/status-label";
import { appRoutes } from "@/lib/app-routes";
import type { PodReviewItemDto } from "@/lib/contract/schemas";
import { FINANCE_COPY } from "@/lib/data/finance/copy";
import { useDocumentDownload, useDocuments } from "@/lib/hooks/use-documents";
import { useNow } from "@/lib/hooks/use-now";
import { stopMoment } from "@/lib/loads/view";
import { minutesSince } from "@/lib/loads/tracking";
import { ageOf } from "@/lib/tracking/view";
import { RECORD_LINK } from "@/lib/ui/constants";
import { zoneLabel } from "@/lib/utils/date-value";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    item: PodReviewItemDto;
}

const copy = FINANCE_COPY.pods;
const SOURCE = { kind: "load" } as const;

export default function PodReviewCard({ item }: Props) {
    const documents = useDocuments(item.loadId);
    const download = useDocumentDownload();
    const now = useNow();
    const [previewing, setPreviewing] = useState(false);
    const document = documents.data?.find((candidate) => candidate.id === item.documentId);
    const facts = [
        { term: copy.carrier, value: item.carrier.name },
        { term: copy.consignee, value: item.consignee },
        { term: copy.delivered, value: item.deliveredAt ? `${stopMoment(item.deliveredAt, item.timeZone)} ${zoneLabel(item.timeZone)}` : copy.noValue },
        { term: copy.pallets, value: item.pallets === null ? copy.noValue : String(item.pallets) },
        { term: copy.signature, value: item.signed ? copy.signed : copy.unsigned },
    ];

    return (
        <div className="flex flex-col gap-3 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <Link href={appRoutes.load(item.loadId)} className={RECORD_LINK}>
                    {item.loadId}
                </Link>
                <span className="text-text-muted text-xs">
                    {pluralize(item.pages, copy.pages)}
                    {now !== null ? ` · ${fillTemplate(copy.submitted, { age: ageOf(minutesSince(item.submittedAt, now)) })}` : null}
                </span>
            </div>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
                {facts.map(({ term, value }) => (
                    <div key={term} className="contents">
                        <dt className="text-text-muted text-xs">{term}</dt>
                        <dd className="text-text">{value}</dd>
                    </div>
                ))}
            </dl>
            <div className="flex flex-col gap-1">
                <span className="haulr-label text-text-muted">{copy.checks}</span>
                <ul className="flex flex-wrap gap-2">
                    {item.checks.map((check) => (
                        <li key={check}>
                            <StatusLabel label={copy.checkNames[check]} tone="warning" />
                        </li>
                    ))}
                </ul>
            </div>
            <Button tone="outline" size="sm" className="self-start" isDisabled={!document} onPress={() => setPreviewing(true)}>
                {copy.open}
            </Button>
            {previewing && document ? (
                <DocumentPreview
                    source={SOURCE}
                    documents={[document]}
                    start={0}
                    zone={item.timeZone}
                    downloading={download.isPending}
                    onDownload={(documentId) => download.mutate(documentId, { onSuccess: ({ url }) => window.location.assign(url) })}
                    onClose={() => setPreviewing(false)}
                />
            ) : null}
        </div>
    );
}
