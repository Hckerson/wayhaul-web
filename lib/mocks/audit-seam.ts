import { AUDIT_RULES } from "@/lib/mocks/audit-routes";
import { AUDIT_SKIPPED } from "@/lib/mocks/audit-skipped";
import { auditMark, recordCallerAudit, recordedSince } from "@/lib/mocks/audit-store";
import { callerOf } from "@/lib/mocks/freight-access";
import { pathOf, resolveRoute } from "@/lib/mocks/match-route";
import type { MockRequest, MockResponse } from "@/lib/types";

const SKIPPED: Record<string, true> = Object.fromEntries(AUDIT_SKIPPED.map((key) => [key, true]));
const READ = "GET";
const FALLBACK = "record";

const idFrom = (body: unknown) => {
    const data = typeof body === "object" && body !== null && "data" in body ? body.data : null;
    return typeof data === "object" && data !== null && "id" in data && typeof data.id === "string" ? data.id : null;
};

const record = async (request: MockRequest, method: string, path: string, mark: number, response: MockResponse) => {
    const caller = await callerOf(request);
    if (!caller || recordedSince(mark, caller.user.id)) return;
    const found = resolveRoute(AUDIT_RULES, method, path);
    const targetId = Object.values(found?.params ?? {})[0] ?? idFrom(response.body) ?? caller.organisation ?? caller.user.id;
    recordCallerAudit(caller, {
        action: found?.handler.action ?? "record.changed",
        target: { type: found?.handler.target ?? path.split("/").filter(Boolean)[1] ?? FALLBACK, id: targetId, label: targetId },
        reason: null,
        changes: [],
    });
};

export const withAudit = async (request: MockRequest, run: () => MockResponse | Promise<MockResponse>) => {
    const method = request.method.toUpperCase();
    const path = pathOf(request.path);
    if (method === READ || resolveRoute(SKIPPED, method, path)) return run();
    const mark = auditMark();
    const response = await run();
    if (response.status >= 200 && response.status < 300) await record(request, method, path, mark, response).catch(() => undefined);
    return response;
};
