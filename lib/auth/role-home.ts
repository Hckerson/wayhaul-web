import { appRoutes } from "@/lib/app-routes";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import { COMPLIANCE_ROLES } from "@/lib/compliance/constants";
import { FINANCE_ROLES } from "@/lib/finance/constants";
import { OPS_DASHBOARD_ROLES } from "@/lib/ops/constants";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import type { RoleKey } from "@/lib/types";

const HOMES = [
    { roles: OPS_DASHBOARD_ROLES, home: appRoutes.operations() },
    { roles: FINANCE_ROLES, home: appRoutes.finance() },
    { roles: COMPLIANCE_ROLES, home: appRoutes.compliance() },
    { roles: SUPPORT_ROLES, home: appRoutes.supportConsole() },
    { roles: ROLE_GROUPS.internal, home: null },
    { roles: ROLE_GROUPS.carrier, home: appRoutes.carrierHome() },
    { roles: ROLE_GROUPS.driver, home: appRoutes.driverHome() },
    { roles: ROLE_GROUPS.shipper, home: appRoutes.shipperHome() },
] as const;

export const roleHome = (roles: readonly RoleKey[]) => HOMES.find((entry) => hasAnyRole(roles, entry.roles))?.home ?? null;
