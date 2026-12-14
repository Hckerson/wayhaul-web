import { hasAnyRole } from "@/lib/auth/roles";
import { NAV_COPY } from "@/lib/data/navigation";
import { NAV_SHARED, NAV_SIDE_ORDER, NAV_SIDE_PREFIXES, NAV_SIDE_ROLES, NAV_WORK } from "@/lib/navigation/primary";
import type { NavEntry, NavGroup, NavSide, NavSideOption, RoleKey } from "@/lib/types";

const under = (pathname: string, prefix: string) => pathname === prefix || pathname.startsWith(prefix.endsWith("/") ? prefix : `${prefix}/`);

const allowed = (entries: readonly NavEntry[], roles: readonly RoleKey[]) => entries.filter((entry) => hasAnyRole(roles, entry.roles));

const heldSides = (roles: readonly RoleKey[]) => NAV_SIDE_ORDER.filter((side) => hasAnyRole(roles, NAV_SIDE_ROLES[side]));

export const sideFor = (pathname: string, roles: readonly RoleKey[]): NavSide | null => {
    const held = heldSides(roles);
    return held.find((side) => NAV_SIDE_PREFIXES[side].some((prefix) => under(pathname, prefix))) ?? held[0] ?? null;
};

export const sideOptions = (roles: readonly RoleKey[], current: NavSide | null): NavSideOption[] =>
    heldSides(roles).flatMap((side) => {
        const first = allowed(NAV_WORK[side], roles)[0];
        return side === current || !first ? [] : [{ side, label: NAV_COPY.sides[side], href: first.href }];
    });

export const navGroups = (roles: readonly RoleKey[], side: NavSide | null): NavGroup[] =>
    [
        { id: "work", label: NAV_COPY.groups.work, entries: side ? allowed(NAV_WORK[side], roles) : [] },
        { id: "shared", label: NAV_COPY.groups.shared, entries: allowed(NAV_SHARED, roles) },
    ].filter((group) => group.entries.length > 0);

const reach = (entry: NavEntry, pathname: string) =>
    Math.max(
        entry.exact ? (pathname === entry.href ? entry.href.length : -1) : under(pathname, entry.href) ? entry.href.length : -1,
        ...(entry.owns ?? []).map((prefix) => (under(pathname, prefix) ? prefix.length : -1)),
    );

export const currentEntry = (groups: readonly NavGroup[], pathname: string) => {
    const ranked = groups.flatMap((group) => group.entries).map((entry) => ({ id: entry.id, length: reach(entry, pathname) }));
    const best = ranked.reduce<{ id: string; length: number } | null>((top, entry) => (entry.length >= 0 && (!top || entry.length > top.length) ? entry : top), null);
    return best?.id ?? null;
};
