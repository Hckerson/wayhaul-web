import type { Metadata } from "next";
import InvoicesBoard from "@/components/common/invoices-board";
import WorkspaceHeading from "@/components/common/workspace-heading";
import WorkspacePage from "@/components/common/workspace-page";
import { can, CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { requireRoles } from "@/lib/auth/guards";
import { parseInvoiceSearch } from "@/lib/billing/invoice-list";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = { title: INVOICES_COPY.meta, robots: { index: false, follow: false } };

export default async function InvoicesPage({ searchParams }: Props) {
    const { roles } = await requireRoles(CAPABILITY_ROLES.readInvoices);
    const initial = parseInvoiceSearch(await searchParams);

    return (
        <WorkspacePage>
            <WorkspaceHeading title={INVOICES_COPY.title} />
            <InvoicesBoard initial={initial} canPay={can(roles, "payInvoices")} />
        </WorkspacePage>
    );
}
