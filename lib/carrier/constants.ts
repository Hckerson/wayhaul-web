import type { LoadStatus } from "@/lib/types";

export const CARRIER_DASHBOARD = {
    payoutBusinessDays: 3,
    assignWarnHours: 2,
    activeStatuses: ["Booked", "Dispatched", "AtPickup", "InTransit", "AtDelivery"],
    beforePickup: ["Booked", "Dispatched", "AtPickup"],
} as const satisfies { payoutBusinessDays: number; assignWarnHours: number; activeStatuses: readonly LoadStatus[]; beforePickup: readonly LoadStatus[] };
