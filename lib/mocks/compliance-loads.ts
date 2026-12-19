import { exceptionStore } from "@/lib/mocks/exception-store";

export const complianceExceptionOf = (loadId: string, now: number) =>
    [...exceptionStore(now).values()].find((record) => record.type === "complianceChange" && record.loadId === loadId && record.status === "open")?.id ?? null;
