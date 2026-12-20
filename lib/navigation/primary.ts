import {
    Add,
    Bookmark,
    Calculator,
    Calendar,
    Catalog,
    Chat,
    Currency,
    Dashboard,
    Delivery,
    DeliveryTruck,
    Document,
    Home,
    Location,
    Notification,
    RecentlyViewed,
    Partnership,
    Finance,
    Headset,
    Receipt,
    Security,
    TaskApproved,
    Upload,
    UserMultiple,
    Wallet,
    WarningAlt,
    WarningSquare,
} from "@carbon/icons-react";
import { appRoutes } from "@/lib/app-routes";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { ROLE_GROUPS } from "@/lib/auth/roles";
import { CLAIM_ACT_ROLES } from "@/lib/claims/constants";
import { AUDIT } from "@/lib/compliance/constants";
import { AUDIT_COPY } from "@/lib/data/audit/copy";
import { COMPLIANCE_ROLES } from "@/lib/compliance/constants";
import { COMPLIANCE_DASHBOARD_COPY } from "@/lib/data/compliance/dashboard-copy";
import { APPROVALS_COPY } from "@/lib/data/approvals/copy";
import { INVOICES_COPY } from "@/lib/data/billing/invoices-copy";
import { CARRIER_COPY } from "@/lib/data/carrier/dashboard-copy";
import { CARRIER_LOADS_COPY } from "@/lib/data/carrier/loads-copy";
import { CLAIMS_COPY } from "@/lib/data/claims/copy";
import { OPS_DASHBOARD_COPY } from "@/lib/data/ops/dashboard-copy";
import { SHIPPER_DASHBOARD_COPY } from "@/lib/data/dashboard/copy";
import { DOCUMENTS_COPY } from "@/lib/data/documents/copy";
import { DRIVER_COPY } from "@/lib/data/driver/copy";
import { FACILITIES_COPY } from "@/lib/data/facilities/copy";
import { FLEET_COPY } from "@/lib/data/fleet/copy";
import { ROSTER_COPY } from "@/lib/data/fleet/roster-copy";
import { LOAD_BOARD_COPY } from "@/lib/data/load-board/copy";
import { IMPORT_COPY } from "@/lib/data/loads/import-copy";
import { POST_COPY } from "@/lib/data/loads/post-copy";
import { SHIPMENTS_COPY } from "@/lib/data/loads/shipments";
import { MESSAGING_COPY } from "@/lib/data/messaging/copy";
import { NAV_COPY } from "@/lib/data/navigation";
import { NOTIFICATIONS_PAGE_COPY } from "@/lib/data/notifications-page";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { QUOTE_DESK_COPY } from "@/lib/data/ops/quote-desk-copy";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { SETTLEMENTS_COPY } from "@/lib/data/settlements/copy";
import { PREFERRED_COPY } from "@/lib/data/tenders/copy";
import { VAULT_ROLES } from "@/lib/documents/constants";
import { ROLE_KEYS } from "@/lib/enums/role-key";
import { FINANCE_COPY } from "@/lib/data/finance/copy";
import { FINANCE_ROLES } from "@/lib/finance/constants";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";
import { SUPPORT_ROLES } from "@/lib/support/constants";
import { OPS_DASHBOARD_ROLES } from "@/lib/ops/constants";
import type { NavEntry, NavSide, RoleKey } from "@/lib/types";

const SHIPPER_WORK = ["shipper.member", "shipper.admin"] as const satisfies readonly RoleKey[];
const LOAD_RECORDS = appRoutes.load("");

export const NAV_SIDE_PREFIXES: Record<NavSide, readonly string[]> = {
    shipper: [appRoutes.shipperHome()],
    carrier: [appRoutes.carrierHome()],
    driver: [appRoutes.driverHome()],
    internal: [appRoutes.operations(), appRoutes.compliance(), appRoutes.finance(), appRoutes.supportConsole()],
};

export const NAV_SIDE_ROLES: Record<NavSide, readonly RoleKey[]> = {
    shipper: ROLE_GROUPS.shipper,
    carrier: ROLE_GROUPS.carrier,
    driver: ROLE_GROUPS.driver,
    internal: ROLE_GROUPS.internal,
};

export const NAV_WORK: Record<NavSide, readonly NavEntry[]> = {
    shipper: [
        { id: "shipper-home", label: SHIPPER_DASHBOARD_COPY.title, href: appRoutes.shipperHome(), icon: Dashboard, roles: [...SHIPPER_WORK, "shipper.finance"], exact: true },
        { id: "shipments", label: SHIPMENTS_COPY.title, href: appRoutes.shipments(), icon: DeliveryTruck, roles: SHIPPER_WORK, owns: [LOAD_RECORDS] },
        { id: "post-load", label: POST_COPY.title, href: appRoutes.postLoad(), icon: Add, roles: CAPABILITY_ROLES.postLoads },
        { id: "import", label: IMPORT_COPY.title, href: appRoutes.bulkImport(), icon: Upload, roles: CAPABILITY_ROLES.importLoads },
        { id: "carriers", label: PREFERRED_COPY.title, href: appRoutes.preferredCarriers(), icon: Partnership, roles: CAPABILITY_ROLES.viewPreferredCarriers },
        { id: "locations", label: FACILITIES_COPY.title, href: appRoutes.locations(), icon: Location, roles: CAPABILITY_ROLES.manageFacilities },
        { id: "approvals", label: APPROVALS_COPY.title, href: appRoutes.approvals(), icon: TaskApproved, roles: ["shipper.approver", "shipper.admin"] },
        { id: "invoices", label: INVOICES_COPY.title, href: appRoutes.invoices(), icon: Receipt, roles: CAPABILITY_ROLES.payInvoices },
        { id: "rate-estimator", label: NAV_COPY.rateEstimator, href: appRoutes.rateEstimator(), icon: Calculator, roles: SHIPPER_WORK },
    ],
    carrier: [
        { id: "carrier-home", label: CARRIER_COPY.title, href: appRoutes.carrierHome(), icon: Dashboard, roles: CAPABILITY_ROLES.planFleet, exact: true },
        { id: "dispatch", label: FLEET_COPY.title, href: appRoutes.dispatchBoard(), icon: Calendar, roles: CAPABILITY_ROLES.planFleet },
        { id: "load-board", label: LOAD_BOARD_COPY.title, href: appRoutes.loadBoard(), icon: Catalog, roles: CAPABILITY_ROLES.bookLoad },
        { id: "my-loads", label: CARRIER_LOADS_COPY.title, href: appRoutes.carrierLoads(), icon: Delivery, roles: CAPABILITY_ROLES.planFleet, owns: [LOAD_RECORDS] },
        { id: "saved", label: SAVED_COPY.title, href: appRoutes.saved(), icon: Bookmark, roles: CAPABILITY_ROLES.bookLoad },
        { id: "fleet", label: ROSTER_COPY.title, href: appRoutes.fleet(), icon: UserMultiple, roles: CAPABILITY_ROLES.planFleet },
        { id: "settlements", label: SETTLEMENTS_COPY.title, href: appRoutes.settlements(), icon: Wallet, roles: CAPABILITY_ROLES.planFleet },
    ],
    driver: [{ id: "driver-home", label: DRIVER_COPY.home.title, href: appRoutes.driverHome(), icon: Home, roles: ROLE_GROUPS.driver }],
    internal: [
        { id: "operations", label: OPS_DASHBOARD_COPY.title, href: appRoutes.operations(), icon: Dashboard, roles: OPS_DASHBOARD_ROLES, exact: true, owns: [LOAD_RECORDS] },
        { id: "exceptions", label: EXCEPTION_COPY.title, href: appRoutes.exceptions(), icon: WarningAlt, roles: ["internal.ops"] },
        { id: "quotes", label: QUOTE_DESK_COPY.title, href: appRoutes.quoteDesk(), icon: Currency, roles: CAPABILITY_ROLES.priceQuotes },
        { id: "compliance", label: COMPLIANCE_DASHBOARD_COPY.title, href: appRoutes.compliance(), icon: Security, roles: COMPLIANCE_ROLES },
        { id: "finance", label: FINANCE_COPY.title, href: appRoutes.finance(), icon: Finance, roles: FINANCE_ROLES, exact: true },
        { id: "finance-invoices", label: INVOICES_COPY.title, href: appRoutes.invoices(), icon: Receipt, roles: FINANCE_ROLES },
        { id: "support-console", label: SUPPORT_CONSOLE_COPY.title, href: appRoutes.supportConsole(), icon: Headset, roles: SUPPORT_ROLES },
    ],
};

export const NAV_SHARED: readonly NavEntry[] = [
    { id: "messages", label: MESSAGING_COPY.title, href: appRoutes.messages(), icon: Chat, roles: ROLE_KEYS },
    { id: "notifications", label: NOTIFICATIONS_PAGE_COPY.title, href: appRoutes.notifications(), icon: Notification, roles: ROLE_KEYS },
    { id: "documents", label: DOCUMENTS_COPY.title, href: appRoutes.documents(), icon: Document, roles: VAULT_ROLES },
    { id: "claims", label: CLAIMS_COPY.title, href: appRoutes.claims(), icon: WarningSquare, roles: CLAIM_ACT_ROLES },
    { id: "audit", label: AUDIT_COPY.title, href: appRoutes.auditLog(), icon: RecentlyViewed, roles: [...AUDIT.orgReaders, ...AUDIT.orgStaffReaders] },
];

export const NAV_SIDE_ORDER: readonly NavSide[] = ["shipper", "carrier", "driver", "internal"];

export const NAV_COLLAPSED_KEY = "haulr.nav.collapsed";
