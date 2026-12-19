import type { AuditEntryDto } from "@/lib/contract/schemas";
import type { MockOrgAuditSeed } from "@/lib/types";

type Who = Pick<MockOrgAuditSeed, "actorEmail" | "actorName" | "actorRole" | "actorType" | "viewAsBy" | "apiKeyLabel">;
type Extra = Pick<MockOrgAuditSeed, "reason" | "changes">;

const DAY = 24;
const member = (actorEmail: string): Who => ({ actorEmail, actorType: "member" });
const dana = member("dispatch@northline.example");
const mara = member("approver@northline.example");
const security = member("security@northline.example");
const ray = member("ray@ridgeway.example");
const pruitt = member("dispatch@ridgeway.example");
const ana = member("driver@ridgeway.example");
const quintero = member("dispatch@bluemesa.example");
const tms: Who = { actorName: "TMS integration", actorRole: "apiKey", actorType: "apiKey", apiKeyLabel: "TMS integration (key …7Q2M)" };
const haulr: Who = { actorName: "Haulr", actorRole: "system", actorType: "system" };
const support = (viewAsBy: string): Who => ({ actorEmail: "support@haulr.test", actorType: "staff", viewAsBy });

const change = (field: string, before: string | null, after: string | null) => ({ field, before, after });
const target = (type: string, id: string, label = id): AuditEntryDto["target"] => ({ type, id, label });
const at = (organisation: string) => (who: Who, hoursAgo: number, action: AuditEntryDto["action"], subject: AuditEntryDto["target"], extra: Extra = {}): MockOrgAuditSeed => ({
    organisation,
    ...who,
    hoursAgo,
    action,
    target: subject,
    ...extra,
});

const northline = at("northline");
const ridgeway = at("ridgeway");
const blueMesa = at("blueMesa");

const POSTED = ["HL-7K2M9QXA", "HL-3RW8TNPE", "HL-9DQ4ZB2M", "HL-6NX2HV9T", "HL-2PV7MW4R"];

export const MOCK_ORG_AUDIT_SEEDS: readonly MockOrgAuditSeed[] = [
    northline(security, 0.4, "security_policy.updated", target("organisation", "northline", "Northline Freight"), { reason: "Quarterly access review", changes: [change("Session length", "12 h", "8 h"), change("Two-step sign-in", "Optional", "Required for admins")] }),
    northline(dana, 2, "tender_rule.updated", target("tenderRule", "tr_dallas", "Dallas outbound dry van"), { changes: [change("Detention free time", "2 h", "3 h"), change("Tender order", "Ridgeway, Blue Mesa", "Ridgeway, Granite, Blue Mesa")] }),
    northline(support("Dana Okafor"), 5, "view_as.started", target("organisation", "northline", "Northline Freight"), { reason: "Ticket TKT-2Q8H4N: dock hours shown wrong on Dallas DC" }),
    northline(support("Dana Okafor"), 4.9, "facility.updated", target("facility", "fac_dallas", "Dallas DC"), { reason: "Ticket TKT-2Q8H4N", changes: [change("Receiving hours", "07:00–15:00", "06:00–16:00")] }),
    northline(support("Dana Okafor"), 4.8, "view_as.ended", target("organisation", "northline", "Northline Freight")),
    ...POSTED.map((id, index) => northline(tms, 8 + index * 6, "load.posted", target("load", id))),
    northline(tms, 9, "load.status_changed", target("load", "HL-7K2M9QXA"), { changes: [change("Reference", "PO 55120", "PO 55120-A")] }),
    northline(mara, 12, "approval.decided", target("approval", "apr_7k2m", "HL-7K2M9QXA spend"), { reason: "Within the lane budget", changes: [change("Decision", "Pending", "Approved"), change("Spend", null, "$2,380.00")] }),
    northline(dana, 20, "invoice.paid", target("invoice", "INV-7H3K2M"), { changes: [change("Status", "Due", "Paid"), change("Paid from", null, "Bank ••6789")] }),
    northline(dana, 26, "payment_method.added", target("paymentMethod", "pm_6789", "Bank ••6789"), { changes: [change("Default method", "Card ••4242", "Bank ••6789")] }),
    northline(dana, 30, "member.invited", target("member", "ines@northline.example", "Ines Navarro"), { changes: [change("Role", null, "Shipper member")] }),
    northline(dana, 34, "member.role_changed", target("member", "usr_approver", "Mara Lindqvist"), { reason: "Covers approvals while Dana travels", changes: [change("Roles", "Shipper member", "Shipper member, Approver")] }),
    northline(mara, 36, "mfa.enabled", target("user", "usr_approver", "Mara Lindqvist"), { changes: [change("Two-step sign-in", "Off", "Authenticator app")] }),
    northline(dana, 40, "password.changed", target("user", "usr_dispatch", "Dana Okafor")),
    northline(dana, 44, "preferred_carrier.added", target("carrier", "ridgeway", "Ridgeway Haulage"), { changes: [change("Tier", null, "Primary")] }),
    northline(dana, 50, "tracking_link.created", target("load", "HL-7K2M9QXA"), { changes: [change("Recipient", null, "Customer receiving desk")] }),
    northline(dana, 58, "claim.filed", target("claim", "CLM-4K7Q2M"), { changes: [change("Amount", null, "$860.00"), change("Type", null, "Shortage")] }),
    northline(security, 70, "api_key.created", target("apiKey", "key_7q2m", "TMS integration (key …7Q2M)"), { reason: "TMS rollout", changes: [change("Scopes", null, "loads:write, tracking:read")] }),
    northline(haulr, 72, "session.revoked", target("user", "usr_dispatch", "Dana Okafor"), { reason: "Signed out after 12 h of inactivity" }),
    northline(security, 96, "audit_log.exported", target("export", "exp_q3", "Audit log, July–September"), { reason: "SOC 2 evidence for Q3" }),
    northline(dana, 140, "facility.created", target("facility", "fac_memphis", "Memphis cross-dock")),
    northline(dana, 30 * DAY, "notification_preferences.updated", target("user", "usr_dispatch", "Dana Okafor"), { changes: [change("Quiet hours", "Off", "22:00–06:00")] }),
    northline(dana, 120 * DAY, "load.posted", target("load", "HL-4MC9RD7K")),
    northline(security, 400 * DAY, "security_policy.updated", target("organisation", "northline", "Northline Freight"), { changes: [change("Allowed sign-in", "Password", "Password or single sign-on")] }),
    ridgeway(ray, 3, "company_document.uploaded", target("companyDocument", "coi_2026", "Insurance certificate, version 2"), { changes: [change("Expires", "Nov 15, 2025", "Dec 28, 2026")] }),
    ridgeway(ray, 6, "payout_method.changed", target("payoutMethod", "po_9930", "Bank ••9930"), { reason: "Moved to the new operating account", changes: [change("Payout account", "Bank ••4821", "Bank ••9930")] }),
    ridgeway(pruitt, 7, "bid.submitted", target("load", "HL-6NX2HV9T"), { changes: [change("Bid", null, "$2,150.00")] }),
    ridgeway(ray, 10, "load.booked", target("load", "HL-3RW8TNPE")),
    ridgeway(ana, 11, "load.status_changed", target("load", "HL-3RW8TNPE"), { changes: [change("Status", "Dispatched", "At pickup")] }),
    ridgeway(pruitt, 14, "load.assigned", target("load", "HL-3RW8TNPE"), { changes: [change("Driver", null, "Ana Ruiz"), change("Truck", null, "Unit 214")] }),
    ridgeway(ray, 22, "settlement.quick_pay_requested", target("settlement", "STL-5RT8VK3M"), { changes: [change("Payout", "Net 30", "Quick pay, 2% fee")] }),
    ridgeway(ray, 30, "vehicle.added", target("vehicle", "veh_221", "Unit 221")),
    ridgeway(ray, 48, "driver.invited", target("member", "tomas@ridgeway.example", "Tomas Reyes")),
    ridgeway(support("Ray Okoro"), 60, "view_as.started", target("organisation", "ridgeway", "Ridgeway Haulage"), { reason: "Ticket TKT-8M3P1Q: quick pay not showing" }),
    ridgeway(support("Ray Okoro"), 59.8, "view_as.ended", target("organisation", "ridgeway", "Ridgeway Haulage")),
    ridgeway(ray, 400, "agreement.signed", target("agreement", "agr_ridgeway", "Haulr carrier agreement")),
    blueMesa(quintero, 96, "company_document.uploaded", target("companyDocument", "coi_renewal", "Insurance certificate renewal"), { changes: [change("Auto liability", null, "$750,000")] }),
    blueMesa(quintero, 120, "bid.submitted", target("load", "HL-6NX2HV9T"), { changes: [change("Bid", null, "$2,240.00")] }),
    blueMesa(quintero, 200, "profile.updated", target("user", "usr_bluemesa", "Mara Quintero"), { changes: [change("Phone", "+1 505 555 0110", "+1 505 555 0142")] }),
];

export const MOCK_AUDIT_NETWORK = {
    ips: ["203.0.113.24", "198.51.100.71", "192.0.2.140"],
    agents: ["Chrome 131 on macOS", "Safari 18 on iPhone", "Edge 131 on Windows"],
    staffIp: "10.20.0.8",
    apiAgent: "haulr-api-client/2.4",
} as const;

export const MOCK_AUDIT_EXPORT = {
    fileName: "haulr-audit-{date}.zip",
    dataName: "audit-log",
    checksumName: "SHA256SUMS",
    manifestName: "manifest.json",
    columns: ["Time", "Actor", "Actor type", "Viewing as", "API key", "Action", "Target type", "Target", "Reason", "Changes", "Correlation ID", "IP", "User agent"],
    changeJoin: "; ",
    arrow: " → ",
    empty: "—",
    listSize: 10,
    messages: {
        reauth: "Confirm it's you before exporting the audit log",
        refused: "Your role can't export the audit log",
    },
} as const;
