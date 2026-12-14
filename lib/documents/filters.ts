import type { z } from "zod";
import { appRoutes } from "@/lib/app-routes";
import type { DocumentVaultFilterKey, DocumentVaultFilters, DocumentVaultQuery } from "@/lib/types";
import { queryString } from "@/lib/utils/query-string";
import { documentVaultQuerySchema } from "@/lib/validations/documents";

export const DOCUMENT_FILTER_KEYS: readonly DocumentVaultFilterKey[] = ["docType", "load", "from", "to", "party"];

export const NO_DOCUMENT_FILTERS: DocumentVaultFilters = { docType: null, load: null, from: null, to: null, party: null };

type Search = Record<string, string | string[] | undefined>;

const EXPORT_ID = /^[\w-]{1,64}$/;

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export const documentFiltersOf = (search: Search) => {
    let adjusted = false;
    const valid = <T>(schema: z.ZodType<T | undefined>, key: DocumentVaultFilterKey): T | null => {
        const raw = single(search[key]);
        if (raw === undefined || raw === "") return null;
        const parsed = schema.safeParse(raw);
        if (parsed.success && parsed.data !== undefined) return parsed.data;
        adjusted = true;
        return null;
    };
    const { shape } = documentVaultQuerySchema;
    const filters: DocumentVaultFilters = {
        docType: valid(shape.docType, "docType"),
        load: valid(shape.load, "load"),
        from: valid(shape.from, "from"),
        to: valid(shape.to, "to"),
        party: valid(shape.party, "party"),
    };
    const job = single(search.export);
    const exportId = job && EXPORT_ID.test(job) ? job : null;
    return { filters, adjusted, exportId };
};

export const vaultQueryOf = ({ docType, load, from, to, party }: DocumentVaultFilters): DocumentVaultQuery => ({
    docType: docType ?? undefined,
    load: load ?? undefined,
    from: from ?? undefined,
    to: to ?? undefined,
    party: party ?? undefined,
});

export const documentsHref = (filters: DocumentVaultFilters, exportId: string | null = null) => `${appRoutes.documents()}${queryString({ ...vaultQueryOf(filters), export: exportId ?? undefined })}`;

export const filteredDocuments = (filters: DocumentVaultFilters) => DOCUMENT_FILTER_KEYS.some((key) => filters[key] !== null);
