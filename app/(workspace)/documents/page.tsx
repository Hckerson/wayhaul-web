import type { Metadata } from "next";
import CompanyDocuments from "@/components/common/company-documents";
import DocumentVault from "@/components/common/document-vault";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { requireRoles } from "@/lib/auth/guards";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { VAULT_ROLES } from "@/lib/documents/constants";
import { documentFiltersOf } from "@/lib/documents/filters";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: DOCUMENTS_COPY.meta, robots: { index: false, follow: false } };

export default async function DocumentsPage({ searchParams }: Props) {
    await requireRoles(VAULT_ROLES);
    const { filters, adjusted, exportId } = documentFiltersOf(await searchParams);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={DOCUMENTS_COPY.title} />
            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <DocumentVault initialFilters={filters} adjusted={adjusted} exportId={exportId} />
                <CompanyDocuments />
            </div>
        </WorkspacePage>
    );
}
