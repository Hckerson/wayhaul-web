import type { AuditEntryDto } from "@/lib/contract/schemas";
import { AUDIT_COPY } from "@/lib/data/audit/copy";
import { TIME_MS } from "@/lib/constants";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

const { entry: copy } = AUDIT_COPY;
const WORD_BREAK = /[._]/g;
const CAPITAL = /(?<=[a-z])(?=[A-Z])/g;

export const AUDIT_TIME_FORMAT = "MMM d, yyyy, h:mm a";

export const humanise = (value: string) => {
    const words = value.replace(WORD_BREAK, " ").replace(CAPITAL, " ").toLowerCase();
    return words.charAt(0).toUpperCase() + words.slice(1);
};

export const auditTime = (iso: string) => dateFormatter(iso, AUDIT_TIME_FORMAT);

export const actorText = (entry: AuditEntryDto) => {
    if (entry.actorType === "staff" && entry.viewAsBy) return fillTemplate(copy.viewAs, { staff: entry.actor.name, member: entry.viewAsBy });
    if (entry.actorType === "apiKey") return fillTemplate(copy.apiKey, { key: entry.apiKeyLabel ?? entry.actor.name });
    return entry.actorType === "system" ? copy.system : entry.actor.name;
};

export const changeText = ({ field, before, after }: AuditEntryDto["changes"][number]) => fillTemplate(copy.change, { field, before: before ?? copy.none, after: after ?? copy.none });

export const targetText = ({ target }: AuditEntryDto) => fillTemplate(copy.target, { type: humanise(target.type), label: target.label });

export const rangeDays = (from: string | null, to: string | null) => (from ? Math.round(((to ? Date.parse(to) : new Date().getTime()) - Date.parse(from)) / TIME_MS.day) : 0);
