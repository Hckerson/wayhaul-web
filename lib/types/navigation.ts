import type { RoleKey } from "@/lib/types/enums";
import type { IconGlyph } from "@/lib/types/ui";

export interface Crumb {
    label: string;
    href: string | null;
}

export type NavSide = "shipper" | "carrier" | "driver" | "internal";

export interface NavEntry {
    id: string;
    label: string;
    href: string;
    icon: IconGlyph;
    roles: readonly RoleKey[];
    owns?: readonly string[];
    exact?: boolean;
}

export interface NavGroup {
    id: string;
    label: string;
    entries: readonly NavEntry[];
}

export interface NavSideOption {
    side: NavSide;
    label: string;
    href: string;
}
