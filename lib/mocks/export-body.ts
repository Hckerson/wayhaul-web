import { MOCK_EXPORTS } from "@/lib/data/mocks/exports";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { auditExportFile } from "@/lib/mocks/audit-export-file";
import { documentFile } from "@/lib/mocks/document-files";
import { freightStore } from "@/lib/mocks/freight-store";
import { deliveryOf, pickupOf } from "@/lib/mocks/load-query";
import { remittanceCsv } from "@/lib/mocks/settlement-views";
import { zipOf } from "@/lib/mocks/zip";
import type { MockExport, MockLoad } from "@/lib/types";
import { csvLine } from "@/lib/utils/csv";

const CSV = "text/csv; charset=utf-8";
const ZIP = "application/zip";

const rowOf = (load: MockLoad) =>
    csvLine([
        load.id,
        load.status,
        MOCK_FACILITIES[pickupOf(load).facility].city,
        MOCK_FACILITIES[deliveryOf(load).facility].city,
        pickupOf(load).windowStart,
        deliveryOf(load).windowStart,
        load.carrier ? MOCK_ORGANISATIONS[load.carrier].name : "",
        load.equipment,
    ]);

const csvOf = (job: MockExport) => {
    if (job.dataset === "remittances") return remittanceCsv(job.loadIds);
    const loads = freightStore().loads;
    const rows = job.loadIds.flatMap((id) => {
        const load = loads.get(id);
        return load ? [rowOf(load)] : [];
    });
    return [MOCK_EXPORTS.columns.join(","), ...rows].join("\n");
};

const zipEntries = (job: MockExport) =>
    job.loadIds.flatMap((id, index) => {
        const file = documentFile(id);
        return file ? [{ name: `${String(index + 1).padStart(4, "0")}-${file.fileName}`, bytes: file.bytes }] : [];
    });

export const bodyOf = (job: MockExport) => {
    if (job.dataset === "audit") return { body: auditExportFile(job), contentType: ZIP };
    return job.dataset === "documents" ? { body: zipOf(zipEntries(job)), contentType: ZIP } : { body: new TextEncoder().encode(csvOf(job)), contentType: CSV };
};
