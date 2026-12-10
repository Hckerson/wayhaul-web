import { TIME_MS } from "@/lib/constants";

export const APPROVALS = {
    refreshMs: 30 * TIME_MS.second,
    pageSize: 50,
    reasonMin: 10,
    reasonMax: 500,
    periodDays: 90,
    expiringMs: TIME_MS.hour,
    slowLaneMs: 5 * TIME_MS.second,
} as const;

export const APPROVAL_VIEWS = ["decide", "mine", "decided"] as const;

export const APPROVER_ROLES = ["shipper.approver", "shipper.admin"] as const;
