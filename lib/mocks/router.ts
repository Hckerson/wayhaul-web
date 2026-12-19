import { MOCK_LATENCY_MS } from "@/lib/constants";
import { routes } from "@/lib/contract/routes";
import { checkReset, confirmReset, login, refreshSession, register, requestReset, resendVerification, verifyEmail } from "@/lib/mocks/auth";
import { withAudit } from "@/lib/mocks/audit-seam";
import { fail } from "@/lib/mocks/http";
import { answerChallenge, challengeStatus } from "@/lib/mocks/mfa";
import { recordFeedback } from "@/lib/mocks/help";
import { createTicket, listTickets } from "@/lib/mocks/support";
import { places } from "@/lib/mocks/geo";
import { estimate, saveEstimate, trend } from "@/lib/mocks/pricing";
import { networkStats } from "@/lib/mocks/stats";
import { organisationStanding } from "@/lib/mocks/standing";
import { payInvoices } from "@/lib/mocks/invoice-pay";
import { findInvoice, invoiceRemittance, listPaymentMethods } from "@/lib/mocks/invoices";
import { acceptInvitation, checkInvitation, recordLocationConsent } from "@/lib/mocks/team";
import { DRIVER_HANDLERS } from "@/lib/mocks/driver-routes";
import { CARRIER_DASHBOARD_HANDLERS } from "@/lib/mocks/carrier-dashboard-routes";
import { FACILITY_HANDLERS } from "@/lib/mocks/facility-routes";
import { ONBOARDING_HANDLERS } from "@/lib/mocks/onboarding-routes";
import { CARRIER_ONBOARDING_HANDLERS } from "@/lib/mocks/carrier-onboarding-routes";
import { COMPLIANCE_HANDLERS } from "@/lib/mocks/compliance-routes";
import { FLEET_HANDLERS } from "@/lib/mocks/fleet-routes";
import { TENDER_HANDLERS } from "@/lib/mocks/tender-routes";
import { QUOTE_REQUEST_HANDLERS } from "@/lib/mocks/quote-request-routes";
import { INVOICE_HANDLERS } from "@/lib/mocks/invoice-routes";
import { MESSAGING_HANDLERS } from "@/lib/mocks/messaging-routes";
import { AMENDMENT_HANDLERS } from "@/lib/mocks/amendment-routes";
import { EXCEPTION_HANDLERS } from "@/lib/mocks/exception-routes";
import { LOAD_BOARD_HANDLERS } from "@/lib/mocks/load-board-routes";
import { DASHBOARD_HANDLERS } from "@/lib/mocks/dashboard-routes";
import { POSTING_HANDLERS } from "@/lib/mocks/posting-routes";
import { BID_HANDLERS } from "@/lib/mocks/bid-routes";
import { SAVED_HANDLERS } from "@/lib/mocks/saved-routes";
import { APPROVAL_HANDLERS } from "@/lib/mocks/approval-routes";
import { CLAIM_HANDLERS } from "@/lib/mocks/claim-routes";
import { PROFILE_HANDLERS } from "@/lib/mocks/profile-routes";
import { DOCUMENT_HANDLERS } from "@/lib/mocks/document-routes";
import { SETTINGS_HANDLERS } from "@/lib/mocks/settings-routes";
import { OPS_DASHBOARD_HANDLERS } from "@/lib/mocks/ops-dashboard-routes";
import { FINANCE_HANDLERS } from "@/lib/mocks/finance-routes";
import { SUPPORT_HANDLERS } from "@/lib/mocks/support-routes";
import { viewAsGate } from "@/lib/mocks/view-as-guard";
import { inviteDriver } from "@/lib/mocks/team-invite";
import { FREIGHT_HANDLERS } from "@/lib/mocks/freight-routes";
import { pathOf, resolveRoute } from "@/lib/mocks/match-route";
import { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import type { LaneQuery, MockHandler, MockRequest, MockResponse } from "@/lib/types";

const NO_MOCK = "No mock handler for";
const ANY_LANE: LaneQuery = { origin: "", destination: "", equipment: EQUIPMENT_TYPES[0], date: "" };

const HANDLERS: Record<string, MockHandler> = {
    [`POST ${routes.authLogin()}`]: login,
    [`POST ${routes.authRefresh()}`]: refreshSession,
    [`POST ${routes.authRegister()}`]: register,
    [`POST ${routes.authRequestPasswordReset()}`]: requestReset,
    [`POST ${routes.authCheckPasswordReset()}`]: checkReset,
    [`POST ${routes.authConfirmPasswordReset()}`]: confirmReset,
    [`POST ${routes.authVerifyEmail()}`]: verifyEmail,
    [`POST ${routes.authResendVerification()}`]: resendVerification,
    [`POST ${routes.authMfaChallenge()}`]: challengeStatus,
    [`POST ${routes.authMfaVerify()}`]: answerChallenge,
    [`POST ${routes.helpRecordFeedback()}`]: recordFeedback,
    [`POST ${routes.supportCreateTicket()}`]: createTicket,
    [`POST ${routes.supportListMine()}`]: listTickets,
    [`GET ${pathOf(routes.pricingEstimate(ANY_LANE))}`]: estimate,
    [`GET ${pathOf(routes.pricingTrend(ANY_LANE))}`]: trend,
    [`POST ${routes.pricingSaveEstimate()}`]: saveEstimate,
    [`GET ${routes.statsNetwork()}`]: networkStats,
    [`GET ${routes.organisationsStanding()}`]: organisationStanding,
    [`POST ${routes.invoicesPay()}`]: payInvoices,
    [`GET ${routes.invoicesFindOne(":invoiceId")}`]: findInvoice,
    [`GET ${routes.paymentMethodsFindAll()}`]: listPaymentMethods,
    [`GET ${routes.invoicesRemittance(":paymentId")}`]: invoiceRemittance,
    [`GET ${pathOf(routes.geoPlaces({ q: "" }))}`]: places,
    [`POST ${routes.teamCheckInvitation()}`]: checkInvitation,
    [`POST ${routes.teamAcceptInvitation()}`]: acceptInvitation,
    [`POST ${routes.teamInviteDriver()}`]: inviteDriver,
    [`POST ${routes.driversRecordLocationConsent()}`]: recordLocationConsent,
    ...FREIGHT_HANDLERS,
    ...DRIVER_HANDLERS,
    ...FLEET_HANDLERS,
    ...QUOTE_REQUEST_HANDLERS,
    ...INVOICE_HANDLERS,
    ...MESSAGING_HANDLERS,
    ...AMENDMENT_HANDLERS,
    ...EXCEPTION_HANDLERS,
    ...CARRIER_DASHBOARD_HANDLERS,
    ...TENDER_HANDLERS,
    ...FACILITY_HANDLERS,
    ...ONBOARDING_HANDLERS,
    ...CARRIER_ONBOARDING_HANDLERS,
    ...COMPLIANCE_HANDLERS,
    ...LOAD_BOARD_HANDLERS,
    ...DASHBOARD_HANDLERS,
    ...POSTING_HANDLERS,
    ...BID_HANDLERS,
    ...SAVED_HANDLERS,
    ...APPROVAL_HANDLERS,
    ...CLAIM_HANDLERS,
    ...PROFILE_HANDLERS,
    ...DOCUMENT_HANDLERS,
    ...SETTINGS_HANDLERS,
    ...OPS_DASHBOARD_HANDLERS,
    ...FINANCE_HANDLERS,
    ...SUPPORT_HANDLERS,
};

const randomLatency = () => MOCK_LATENCY_MS.min + Math.random() * (MOCK_LATENCY_MS.max - MOCK_LATENCY_MS.min);

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function mockRequest(request: MockRequest, latency = randomLatency()): Promise<MockResponse> {
    await pause(latency);
    const method = request.method.toUpperCase();
    const path = request.path.split("?")[0];
    const gated = await viewAsGate(request, method, path);
    if (gated) return gated;
    const found = resolveRoute(HANDLERS, method, path);
    return found ? withAudit(request, () => found.handler(request, found.params)) : fail(404, `${NO_MOCK} ${method} ${path}`, request.path);
}

export const toResponse = ({ status, body, headers }: MockResponse) =>
    new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });
