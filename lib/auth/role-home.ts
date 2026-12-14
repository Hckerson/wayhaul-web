import { appRoutes } from "@/lib/app-routes";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import { OPS_DASHBOARD_ROLES } from "@/lib/ops/constants";
import type { RoleKey } from "@/lib/types";

const HOMES = [
    { roles: OPS_DASHBOARD_ROLES, home: appRoutes.operations() },
    { roles: ROLE_GROUPS.internal, home: null },
    { roles: ROLE_GROUPS.carrier, home: appRoutes.carrierHome() },
    { roles: ROLE_GROUPS.driver, home: appRoutes.driverHome() },
    { roles: ROLE_GROUPS.shipper, home: appRoutes.shipperHome() },
] as const;

export const roleHome = (roles: readonly RoleKey[]) => HOMES.find((entry) => hasAnyRole(roles, entry.roles))?.home ?? null;
