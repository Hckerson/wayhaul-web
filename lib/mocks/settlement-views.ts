import { addBusinessDays, format } from "date-fns";
import { TIME_MS } from "@/lib/constants";
import type { ChargeDto, MoneyDto, QuickPayOutcomeDto, SettlementDeductionDto, SettlementDto, SettlementRowDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { PAYOUT_REASONS } from "@/lib/data/finance/copy";
import { MOCK_SETTLEMENTS } from "@/lib/data/mocks/settlements";
import { MOCK_ORGANISATIONS } from "@/lib/data/mocks/team";
import { CURRENCY } from "@/lib/loads/constants";
import { financeStore, payoutFailed } from "@/lib/mocks/finance-store";
import { freightStore } from "@/lib/mocks/freight-store";
import { moneyOf } from "@/lib/mocks/load-views";
import { settlementAdjustments } from "@/lib/mocks/settlement-claims";
import type { LoadStatus, MockLoad, MockQuickPay, QuickPayReason, SettlementStatus } from "@/lib/types";
import { csvLine } from "@/lib/utils/csv";

export interface SettlementView {
    load: MockLoad;
    row: SettlementRowDto;
    money: MoneyDto;
    deductions: SettlementDeductionDto[];
}

const SETTLED: ReadonlySet<LoadStatus> = new Set(["PodVerified", "Invoiced", "Paid", "Closed", "Disputed"]);
const DATE_VALUE = "yyyy-MM-dd";
const rules = MOCK_SETTLEMENTS;

const holder = globalThis as typeof globalThis & { haulrQuickPays?: Map<string, MockQuickPay>; haulrQuickPayKeys?: Map<string, QuickPayOutcomeDto> };

export const quickPays = () => (holder.haulrQuickPays ??= new Map<string, MockQuickPay>());

export const quickPayKeys = () => (holder.haulrQuickPayKeys ??= new Map<string, QuickPayOutcomeDto>());

export const settlementIdOf = (loadId: string) => `STL-${loadId.replace(/^HL-/, "")}`;

export const loadIdOf = (settlementId: string) => `HL-${settlementId.replace(/^STL-/, "")}`;

export const feeOf = (grossCents: number) => Math.round((grossCents * rules.quickPayPercent) / 100);

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

const failed = (load: MockLoad) => Boolean(load.carrier) && payoutFailed(load.id);

const statusOf = (load: MockLoad, quick: MockQuickPay | undefined, now: number): SettlementStatus => {
    if (quick) return quick.arrivesBy > now ? "processing" : "paid";
    if (failed(load)) return "failed";
    if (load.status === "Paid" || load.status === "Closed") return "paid";
    return load.status === "Disputed" ? "disputed" : "scheduled";
};

const reasonOf = (status: SettlementStatus, expected: number | null, now: number): QuickPayReason | null => {
    if (status !== "scheduled") return status;
    return expected !== null && expected - now <= rules.dueDays * TIME_MS.day ? "due" : null;
};

const placeOf = (facility: string) => ({ city: MOCK_FACILITIES[facility].city, region: MOCK_FACILITIES[facility].region });

export const settlementOf = (load: MockLoad, now: number): SettlementView => {
    const quick = quickPays().get(load.id);
    const id = settlementIdOf(load.id);
    const { deductions, extras } = settlementAdjustments(load.id, id);
    const base = moneyOf(load.charges, "carrier");
    const carrier = { totalCents: base.totalCents + sum(extras.map((extra) => extra.amountCents)), parts: [...base.parts, ...extras] };
    const feeCents = quick?.feeCents ?? 0;
    const deductionsCents = sum(deductions.map((deduction) => deduction.amountCents ?? 0));
    const status = statusOf(load, quick, now);
    const expected = status === "paid" || status === "processing" ? null : Math.max(now, addBusinessDays(Date.parse(load.updatedAt), rules.businessDays).getTime());
    const paidAt = status === "paid" ? (quick?.arrivesBy ?? Date.parse(load.updatedAt)) : null;
    const reason = reasonOf(status, expected, now);
    const netCents = carrier.totalCents - deductionsCents - feeCents;
    const parts: ChargeDto[] = [
        ...carrier.parts,
        ...deductions.map((deduction): ChargeDto => ({ kind: "deduction", amountCents: deduction.amountCents ?? 0, status: deduction.disputed ? "disputed" : "agreed" })),
        ...(feeCents > 0 ? [{ kind: "quickPayFee", amountCents: feeCents, status: "agreed" } satisfies ChargeDto] : []),
    ];
    return {
        load,
        row: {
            id,
            loadId: load.id,
            shipper: { id: load.shipper, name: MOCK_ORGANISATIONS[load.shipper].name },
            origin: placeOf(load.stops[0].facility),
            destination: placeOf(load.stops[load.stops.length - 1].facility),
            status,
            expectedDate: expected === null ? null : format(expected, DATE_VALUE),
            paidAt: paidAt === null ? null : new Date(paidAt).toISOString(),
            currency: CURRENCY,
            grossCents: carrier.totalCents,
            deductionsCents,
            netCents,
            heldCents: status === "disputed" ? sum(deductions.filter((deduction) => deduction.disputed).map((deduction) => deduction.amountCents ?? 0)) : null,
            quickPay: { eligible: reason === null, reason },
            failureReason: status === "failed" ? PAYOUT_REASONS[financeStore().payouts.get(load.id)?.reason ?? "accountClosed"] : null,
        },
        money: { totalCents: netCents, currency: CURRENCY, pending: false, parts },
        deductions,
    };
};

export const carrierSettlements = (carrier: string, now: number) =>
    [...freightStore().loads.values()].filter((load) => load.carrier === carrier && (SETTLED.has(load.status) || quickPays().has(load.id))).map((load) => settlementOf(load, now));

export const shapedRow = (row: SettlementRowDto, visible: boolean): SettlementRowDto =>
    visible ? row : { ...row, grossCents: null, deductionsCents: null, netCents: null, heldCents: null };

export const shapedDetail = ({ row, money, deductions }: SettlementView, visible: boolean): SettlementDto => ({
    settlement: shapedRow(row, visible),
    money: visible ? money : null,
    deductions: visible ? deductions : deductions.map((deduction) => ({ ...deduction, amountCents: null })),
});

const cents = (value: number | null) => (value === null ? "" : (value / 100).toFixed(2));

export const remittanceCsv = (loadIds: readonly string[]) => {
    const now = new Date().getTime();
    const rows = loadIds.flatMap((loadId) => {
        const load = freightStore().loads.get(loadId);
        if (!load) return [];
        const { row } = settlementOf(load, now);
        return [csvLine([row.id, row.loadId, row.shipper.name, row.status, row.expectedDate ?? "", row.paidAt ?? "", cents(row.grossCents), cents(row.deductionsCents), cents(row.netCents)])];
    });
    return [rules.remittanceColumns.join(","), ...rows].join("\n");
};
