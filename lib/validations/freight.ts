import { z } from "zod";
import {
    apiEnvelopeDtoSchema,
    bulkTrackingLinkResultDtoSchema,
    bulkTrackingLinksDtoSchema,
    exportJobDtoSchema,
    loadExportRequestDtoSchema,
    loadFacetsDtoSchema,
    checkCallResponseDtoSchema,
    documentDtoSchema,
    downloadLinkDtoSchema,
    loadCancellationDtoSchema,
    loadCountDtoSchema,
    loadDtoSchema,
    loadEventPageDtoSchema,
    loadPageDtoSchema,
    loadPositionsDtoSchema,
    stopInstructionsDtoSchema,
    mapPositionDtoSchema,
    notificationPageDtoSchema,
    quickFindDtoSchema,
    trackingLinkDtoSchema,
    trackingSendReceiptDtoSchema,
    unreadCountDtoSchema,
    uploadRequestDtoSchema,
    uploadTicketDtoSchema,
} from "@/lib/contract/schemas";
import { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import { LOAD_STATUSES } from "@/lib/enums/load-status";
import {
    DOCUMENT_RULES,
    LOAD_PAGE_SIZE,
    LOAD_REASON_MAX,
    LOAD_SEARCH_MAX,
    QUERY_BASE,
    QUICK_FIND,
    STOP_INSTRUCTIONS,
    TIMELINE_CATEGORIES,
} from "@/lib/loads/constants";
import { LOAD_DATE_FIELDS, LOAD_FILTER_LIMITS, LOAD_SORTS } from "@/lib/loads/shipments";

export const enveloped = <T extends z.ZodType>(data: T) => apiEnvelopeDtoSchema.extend({ data });

const commaList = <T extends z.ZodType<unknown, string>>(item: T) =>
    z
        .string()
        .transform((value) => value.split(",").filter(Boolean))
        .pipe(z.array(item));

export const loadListQuerySchema = z.object({
    status: commaList(z.enum(LOAD_STATUSES)).optional(),
    equipment: commaList(z.enum(EQUIPMENT_TYPES)).optional(),
    q: z.string().trim().max(LOAD_SEARCH_MAX).optional(),
    late: z.enum(["true", "false"]).optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(LOAD_PAGE_SIZE.max).optional(),
    sort: z.enum(LOAD_SORTS).optional(),
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    dateField: z.enum(LOAD_DATE_FIELDS).optional(),
    origin: z.string().trim().max(LOAD_FILTER_LIMITS.place).optional(),
    destination: z.string().trim().max(LOAD_FILTER_LIMITS.place).optional(),
    carrier: z.string().trim().max(LOAD_FILTER_LIMITS.party).optional(),
    exceptions: z.enum(["true", "false"]).optional(),
    batch: z.string().trim().max(LOAD_FILTER_LIMITS.party).optional(),
    needsAssignment: z.enum(["true", "false"]).optional(),
    shipper: z.string().trim().max(LOAD_FILTER_LIMITS.party).optional(),
    driver: z.string().trim().max(LOAD_FILTER_LIMITS.party).optional(),
    affectedByCompliance: z.enum(["true", "false"]).optional(),
}).refine(({ from, to }) => !from || !to || from <= to);

export const bulkTrackingSchema = bulkTrackingLinksDtoSchema.extend({
    loadIds: z.array(z.string().max(LOAD_FILTER_LIMITS.party)).min(1).max(LOAD_FILTER_LIMITS.ids),
    reason: z.string().trim().max(LOAD_REASON_MAX).optional(),
});

export const exportRequestSchema = loadExportRequestDtoSchema.extend({
    loadIds: z.array(z.string().max(LOAD_FILTER_LIMITS.party)).min(1).max(LOAD_FILTER_LIMITS.exportIds).optional(),
});

export const positionsQuerySchema = z.object({ loadIds: commaList(z.string().max(LOAD_FILTER_LIMITS.party)).optional() });

export const timelineQuerySchema = z.object({
    category: z.enum(TIMELINE_CATEGORIES).optional(),
    cursor: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(LOAD_PAGE_SIZE.max).optional(),
});

export const quickFindQuerySchema = z.object({ q: z.string().trim().min(QUICK_FIND.min).max(QUICK_FIND.max) });

export const documentFileSchema = uploadRequestDtoSchema.extend({
    fileName: z.string().trim().min(1).max(DOCUMENT_RULES.nameMax),
    sizeBytes: z.number().int().min(1).max(DOCUMENT_RULES.maxBytes),
});

export const pageQuerySchema = timelineQuerySchema.omit({ category: true });

export const stopInstructionsSchema = stopInstructionsDtoSchema.extend({ instructions: z.string().trim().max(STOP_INSTRUCTIONS.max) });

export const queryOf = (path: string) => Object.fromEntries(new URL(path, QUERY_BASE).searchParams);

export const loadPageEnvelopeSchema = enveloped(loadPageDtoSchema);
export const loadEnvelopeSchema = enveloped(loadDtoSchema);
export const loadCancellationEnvelopeSchema = enveloped(loadCancellationDtoSchema);
export const loadCountsEnvelopeSchema = enveloped(z.array(loadCountDtoSchema));
export const loadPositionsEnvelopeSchema = enveloped(loadPositionsDtoSchema);
export const mapPositionsEnvelopeSchema = enveloped(z.array(mapPositionDtoSchema));
export const checkCallEnvelopeSchema = enveloped(checkCallResponseDtoSchema);
export const loadEventsEnvelopeSchema = enveloped(loadEventPageDtoSchema);
export const trackingLinksEnvelopeSchema = enveloped(z.array(trackingLinkDtoSchema));
export const trackingLinkEnvelopeSchema = enveloped(trackingLinkDtoSchema);
export const trackingSendEnvelopeSchema = enveloped(trackingSendReceiptDtoSchema);
export const documentsEnvelopeSchema = enveloped(z.array(documentDtoSchema));
export const documentEnvelopeSchema = enveloped(documentDtoSchema);
export const uploadTicketEnvelopeSchema = enveloped(uploadTicketDtoSchema);
export const downloadLinkEnvelopeSchema = enveloped(downloadLinkDtoSchema);
export const notificationPageEnvelopeSchema = enveloped(notificationPageDtoSchema);
export const unreadCountEnvelopeSchema = enveloped(unreadCountDtoSchema);
export const quickFindEnvelopeSchema = enveloped(quickFindDtoSchema);
export const loadFacetsEnvelopeSchema = enveloped(loadFacetsDtoSchema);
export const bulkTrackingEnvelopeSchema = enveloped(z.array(bulkTrackingLinkResultDtoSchema));
export const exportJobEnvelopeSchema = enveloped(exportJobDtoSchema);
