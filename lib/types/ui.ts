import type { ReactNode } from "react";
import type { CarbonIconType } from "@carbon/icons-react";

export type ControlSize = "sm" | "md" | "lg" | "xl";

export type ButtonSize = ControlSize | "wide" | "inline";

export type ButtonTone = "ink" | "accent" | "outline" | "quiet" | "ghost" | "danger" | "link";

export type SignalTone = "neutral" | "live" | "success" | "warning" | "danger" | "info" | "muted";

export type CornerTone = "muted" | "accent" | "error";

export type IconGlyph = CarbonIconType;

export interface ChoiceOption<T extends string> {
    value: T;
    label: string;
    detail?: string;
    disabledReason?: string;
}

export interface MenuEntry {
    id: string;
    label: string;
    icon?: IconGlyph;
    href?: string;
    destructive?: boolean;
    disabledReason?: string;
    pending?: boolean;
}

export interface TabItem {
    id: string;
    label: string;
    count?: number;
    disabledReason?: string;
}

export interface TableColumn<Row> {
    key: string;
    label: string;
    sortable?: boolean;
    align?: "start" | "end";
    rowHeader?: boolean;
    width?: string;
    phone?: "aside" | "hidden";
    cell: (row: Row) => ReactNode;
}

export interface TableSelection {
    keys: ReadonlySet<string>;
    count?: number;
    onChange: (keys: ReadonlySet<string>) => void;
    actions?: (keys: ReadonlySet<string>) => ReactNode;
}

export interface TableRowMenu<Row> {
    items: (row: Row) => readonly MenuEntry[];
    onAction: (row: Row, id: string) => void;
    onOpenChange?: (row: Row, isOpen: boolean) => void;
}

export interface TablePreview<Row> {
    open: string | null;
    onOpen: (key: string | null) => void;
    render: (row: Row) => ReactNode;
}

export interface TableSort {
    column: string;
    direction: "ascending" | "descending";
}

export type FileUploadState = "uploading" | "scanning" | "uploaded" | "rejected" | "failed";

export interface FieldControl {
    id: string;
    invalid: boolean;
    "aria-invalid": true | undefined;
    "aria-describedby": string | undefined;
    "aria-labelledby": string;
}

export interface DateRangeValue {
    start: string;
    end: string;
}

export type DateTiming = { granularity?: "day"; timeZone?: undefined; step?: undefined } | { granularity: "minute"; timeZone: string; step?: number };

export interface DateControl {
    id?: string;
    min?: string;
    max?: string;
    size?: ControlSize;
    invalid?: boolean;
    isDisabled?: boolean;
    isReadOnly?: boolean;
    isRequired?: boolean;
    "aria-label"?: string;
    "aria-labelledby"?: string;
    "aria-describedby"?: string;
    "aria-invalid"?: boolean;
}

export interface ReorderLabels {
    grab: string;
    grabbed: string;
    moved: string;
    dropped: string;
    cancelled: string;
    moveUp: string;
    moveDown: string;
    remove: string;
    removeBlocked: string;
}
