"use client";
import CompanyDocumentItem from "@/components/common/company-document-item";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { useCompanyDocuments } from "@/lib/hooks/use-org-documents";
import { fillTemplate } from "@/lib/utils/fill-template";

const copy = DOCUMENTS_COPY.company;

export default function CompanyDocuments() {
    const query = useCompanyDocuments();
    const data = query.data;
    const note = data ? fillTemplate(copy.note, { days: data.reminderDays.join(", ") }) : undefined;

    return (
        <Panel label={copy.title} aside={note ? <span className="text-text-muted text-xs">{note}</span> : undefined}>
            {data ? (
                <ul className="flex flex-col">
                    {data.items.map((requirement) => (
                        <CompanyDocumentItem key={requirement.type} requirement={requirement} />
                    ))}
                </ul>
            ) : query.isError ? (
                <div role="alert" className="flex flex-col items-start gap-2">
                    <p className="text-error text-sm">{copy.failed}</p>
                    <Button tone="ghost" size="sm" onPress={() => void query.refetch()}>
                        {copy.retry}
                    </Button>
                </div>
            ) : (
                <Skeleton className="h-24 w-full" />
            )}
        </Panel>
    );
}
