import type { ActOnExceptionDto, ExceptionHistoryDto } from "@/lib/contract/schemas";
import { recordEvent, type MockCaller } from "@/lib/mocks/freight-access";
import { EXCEPTION_TONU_CENTS } from "@/lib/ops/constants";
import type { ExceptionAction, LoadStatus, MockCharge, MockException, MockLoad } from "@/lib/types";

const KINDS: Record<ExceptionAction, ExceptionHistoryDto["kind"]> = { retender: "retendered", approveDetention: "detentionApproved", cancel: "cancelled", hold: "held" };

const move = (load: MockLoad, caller: MockCaller, to: LoadStatus, fields: Partial<MockLoad>, reason: string | undefined) => {
    const from = load.status;
    Object.assign(load, { ...fields, status: to, version: load.version + 1, updatedAt: new Date().toISOString(), updatedBy: caller.user.name } satisfies Partial<MockLoad>);
    recordEvent(load.id, caller, { type: "statusChanged", category: "status", fromStatus: from, toStatus: to, reason: reason ?? null });
};

const charge = (party: MockCharge["party"], kind: MockCharge["kind"], amountCents: number): MockCharge => ({ party, kind, amountCents, status: "agreed" });

export const applyAction = (record: MockException, load: MockLoad, caller: MockCaller, { action, chargeTonu, note }: ActOnExceptionDto) => {
    if (action === "retender") move(load, caller, "Posted", { carrier: null, driver: null, truck: null }, note);
    if (action === "hold") move(load, caller, "OnHold", { heldFrom: load.status }, note);
    if (action === "cancel") {
        const tonu = chargeTonu ? [charge("shipper", "fee", EXCEPTION_TONU_CENTS), charge("carrier", "accessorial", EXCEPTION_TONU_CENTS)] : [];
        move(load, caller, "Cancelled", { charges: [...load.charges, ...tonu] }, note);
    }
    if (action === "approveDetention" && record.detentionCents) {
        load.charges = [...load.charges, charge("shipper", "accessorial", record.detentionCents), charge("carrier", "accessorial", record.detentionCents)];
        load.version += 1;
    }
    return KINDS[action];
};
