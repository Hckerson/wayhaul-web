import { TIME_MS } from "@/lib/constants";
import type { AlertChannel, AlertFrequency, AlertSettings } from "@/lib/types";

export const SAVED = {
    searchLimit: 25,
    watchLimit: 200,
    nameMax: 80,
    queryMax: 2000,
    refreshMs: TIME_MS.minute,
    dayFormat: "EEE, MMM d",
} as const;

export const ALERT_CHANNELS = ["inApp", "email", "sms"] as const satisfies readonly AlertChannel[];

export const ALERT_FREQUENCIES = ["instant", "hourly", "daily"] as const satisfies readonly AlertFrequency[];

export const DEFAULT_ALERT: AlertSettings = { channels: ["inApp"], frequency: "daily" };

export const SAVED_ASKS = ["alerts", "rename", "delete"] as const;
