import type { NavSide } from "@/lib/types";

export const NAV_COPY = {
    label: "Primary",
    menu: "Menu",
    close: "Close menu",
    collapse: "Collapse navigation",
    expand: "Expand navigation",
    rateEstimator: "Rate estimator",
    groups: { work: "Work", shared: "Shared" },
    switchSide: "Switch workspace",
    sides: { shipper: "Shipper", carrier: "Carrier", driver: "Driver", internal: "Haulr" } satisfies Record<NavSide, string>,
} as const;
