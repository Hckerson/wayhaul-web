import type { SavedSearchAlertDto } from "@/lib/contract/schemas";
import type { SAVED_ASKS } from "@/lib/saved/constants";

export type AlertChannel = SavedSearchAlertDto["channels"][number];

export type AlertFrequency = SavedSearchAlertDto["frequency"];

export type SavedSearchAsk = (typeof SAVED_ASKS)[number];

export interface AlertSettings {
    channels: AlertChannel[];
    frequency: AlertFrequency;
}

export interface MockSavedSearch {
    id: string;
    owner: string;
    name: string;
    query: string;
    alert: SavedSearchAlertDto;
    lastViewedAt: string;
    createdAt: string;
    version: number;
    keys: string[];
}

export interface MockSavedSearchSpec {
    id: string;
    owner: string;
    name: string;
    query: string;
    channels: AlertChannel[];
    frequency: AlertFrequency;
    pausedForDays?: number;
    viewedHoursAgo: number;
    ageDays: number;
}
