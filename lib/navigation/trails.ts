import { appRoutes } from "@/lib/app-routes";
import { hasAnyRole, ROLE_GROUPS } from "@/lib/auth/roles";
import { CARRIER_COPY } from "@/lib/data/carrier/dashboard-copy";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";
import { SHIPPER_DASHBOARD_COPY } from "@/lib/data/dashboard/copy";
import { DRIVER_COPY } from "@/lib/data/driver/copy";
import { FLEET_COPY } from "@/lib/data/fleet/copy";
import { LOAD_BOARD_COPY } from "@/lib/data/load-board/copy";
import { LOAD_COPY } from "@/lib/data/loads/copy";
import { SHIPMENTS_COPY } from "@/lib/data/loads/shipments";
import { backTo, withBack } from "@/lib/navigation/back";
import type { Crumb, RoleKey } from "@/lib/types";

const PARENTS = {
    dashboard: (): Crumb => ({ label: LOAD_COPY.trail.root, href: appRoutes.dashboard() }),
    shipperHome: (): Crumb => ({ label: SHIPPER_DASHBOARD_COPY.title, href: appRoutes.shipperHome() }),
    shipments: (back: string | null): Crumb => ({ label: SHIPMENTS_COPY.title, href: backTo(back, appRoutes.shipments()) }),
    carrierHome: (): Crumb => ({ label: CARRIER_COPY.title, href: appRoutes.carrierHome() }),
    myLoads: (back: string | null): Crumb => ({ label: CARRIER_LOADS_COPY.title, href: backTo(back, appRoutes.carrierLoads()) }),
    plan: (back: string | null): Crumb => ({ label: FLEET_COPY.title, href: backTo(back, appRoutes.dispatchBoard()) }),
    loadBoard: (back: string | null): Crumb => ({ label: LOAD_BOARD_COPY.title, href: backTo(back, appRoutes.loadBoard()) }),
    trips: (): Crumb => ({ label: DRIVER_COPY.home.title, href: appRoutes.driverHome() }),
    invoices: (): Crumb => ({ label: LOAD_COPY.trail.invoices, href: appRoutes.invoices() }),
};

export const loadTrail = (roles: readonly RoleKey[], back: string | null): Crumb[] => {
    if (hasAnyRole(roles, ROLE_GROUPS.shipper)) return [PARENTS.shipperHome(), PARENTS.shipments(back)];
    if (hasAnyRole(roles, ROLE_GROUPS.carrier)) return [PARENTS.carrierHome(), PARENTS.myLoads(back)];
    return [PARENTS.dashboard()];
};

export const amendmentTrail = (roles: readonly RoleKey[], loadId: string, back: string | null): Crumb[] => [
    ...loadTrail(roles, back),
    { label: loadId, href: withBack(appRoutes.load(loadId), back) },
];

export const bookingTrail = (loadId: string, back: string | null): Crumb[] => [PARENTS.loadBoard(back), { label: loadId, href: null }];

export const invoiceTrail = (): Crumb[] => [PARENTS.shipperHome(), PARENTS.invoices()];

export const importTrail = (back: string | null): Crumb[] => [PARENTS.shipperHome(), PARENTS.shipments(back)];

export const tripTrail = (): Crumb[] => [PARENTS.trips()];

export const shipmentsTrail = (): Crumb[] => [PARENTS.shipperHome()];

export const bidsTrail = (loadId: string, back: string | null): Crumb[] => [PARENTS.shipperHome(), PARENTS.shipments(back), { label: loadId, href: withBack(appRoutes.load(loadId), back) }];

export const claimTrail = (): Crumb[] => [{ label: CLAIMS_COPY.title, href: appRoutes.claims() }];

export const vettingTrail = (): Crumb[] => [{ label: VETTING_COPY.trail.root, href: appRoutes.compliance() }];
