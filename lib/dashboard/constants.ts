import { TIME_MS } from "@/lib/constants";
import type { LoadStatus, ShipmentStage } from "@/lib/types";

export const DASHBOARD = {
    refreshMs: TIME_MS.minute,
    staleMinutes: 5,
    guideKey: "haulr:setup-guide-hidden:",
} as const;

export const METRIC_PERIODS = ["week", "30d", "quarter"] as const;

export const ACTIVE_GROUPS = [
    { id: "posted", statuses: ["Posted"], stage: "waiting" },
    { id: "booked", statuses: ["Booked", "Dispatched"], stage: "waiting" },
    { id: "inTransit", statuses: ["AtPickup", "InTransit", "AtDelivery"], stage: "moving" },
    { id: "awaitingPod", statuses: ["Delivered"], stage: "done" },
] as const satisfies readonly { id: string; statuses: readonly LoadStatus[]; stage: ShipmentStage }[];
