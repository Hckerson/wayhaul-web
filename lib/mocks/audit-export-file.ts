import type { AuditEntryDto } from "@/lib/contract/schemas";
import { MOCK_AUDIT_EXPORT } from "@/lib/data/mocks/audit";
import { auditEntryById, toAuditDto } from "@/lib/mocks/audit-store";
import { sha256Hex } from "@/lib/mocks/sha256";
import { zipOf } from "@/lib/mocks/zip";
import type { MockExport } from "@/lib/types";
import { csvLine } from "@/lib/utils/csv";

const { arrow, changeJoin, empty } = MOCK_AUDIT_EXPORT;

const changesText = (changes: AuditEntryDto["changes"]) => changes.map(({ field, before, after }) => `${field}: ${before ?? empty}${arrow}${after ?? empty}`).join(changeJoin);

const rowOf = (entry: AuditEntryDto) =>
    csvLine([entry.at, entry.actor.name, entry.actorType, entry.viewAsBy ?? "", entry.apiKeyLabel ?? "", entry.action, entry.target.type, entry.target.label, entry.reason ?? "", changesText(entry.changes), entry.correlationId, entry.ip ?? "", entry.userAgent ?? ""]);

export const auditExportFile = (job: MockExport) => {
    const rows = job.loadIds.flatMap((id) => {
        const entry = auditEntryById(id);
        return entry ? [toAuditDto(entry, job.readerRoles ?? [])] : [];
    });
    const json = job.format === "json";
    const name = `${MOCK_AUDIT_EXPORT.dataName}.${json ? "json" : "csv"}`;
    const data = new TextEncoder().encode(json ? JSON.stringify(rows, null, 2) : [csvLine(MOCK_AUDIT_EXPORT.columns), ...rows.map(rowOf)].join("\n"));
    const checksum = sha256Hex(data);
    const manifest = { dataset: "audit", format: json ? "json" : "csv", rowCount: rows.length, createdAt: new Date(job.createdAt).toISOString(), files: [{ name, sha256: checksum, bytes: data.length }] };
    return zipOf([
        { name, bytes: data },
        { name: MOCK_AUDIT_EXPORT.checksumName, bytes: new TextEncoder().encode(`${checksum}  ${name}\n`) },
        { name: MOCK_AUDIT_EXPORT.manifestName, bytes: new TextEncoder().encode(JSON.stringify(manifest, null, 2)) },
    ]);
};
