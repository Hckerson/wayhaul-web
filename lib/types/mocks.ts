import type { AccountSide } from "@/lib/types/auth";
import type { RoleKey } from "@/lib/types/enums";
import type { LaneQuery } from "@/lib/types/quote";
import type { InvitationStatus, TeamRole } from "@/lib/types/team";
import type { HandOffTeam, TicketCategory, TicketStatus, TicketUrgency, ViewAsClaims } from "@/lib/types/support";

export interface MockUser {
    id: string;
    name: string;
    email: string;
    password: string;
    role: "ADMIN" | "USER";
    roles: RoleKey[];
    verified: boolean;
    mfa: boolean;
}

export type MockScenario = { kind: "rate-limited"; retryAfter: number } | { kind: "unavailable" };

export interface MockChallenge {
    email: string;
    attemptsRemaining: number;
}

export interface MockErrorDetails {
    attemptsRemaining?: number;
    changedBy?: string | null;
    changedAt?: string | null;
}

export interface MockRequest {
    method: string;
    path: string;
    body: unknown;
    token?: string;
}

export type MockParams = Record<string, string>;

export interface MockResponse {
    status: number;
    body: unknown;
    headers?: Record<string, string>;
}

export type MockHandler = (request: MockRequest, params: MockParams) => MockResponse | Promise<MockResponse>;

export interface MockTicket {
    reference: string;
    key: string;
    owner: string;
    subject: string;
    category: TicketCategory;
    urgency: TicketUrgency;
    status: TicketStatus;
    updated: string;
    description: string;
    load: string | null;
    createdAt: string;
    firstResponseAt: string | null;
    assignee: { id: string; name: string } | null;
    writeConsent: boolean;
    handoff: { team: HandOffTeam; reason: string; by: string; at: string } | null;
    linkedUser: string | null;
    version: number;
}

export interface MockOrganisation {
    name: string;
    side: AccountSide;
    sso: boolean;
}

export interface MockInvitation {
    email: string;
    organisation: string;
    inviter: string;
    role: TeamRole;
    status: InvitationStatus;
    sentAt?: string;
    resends?: number;
}

export interface MockSavedEstimate {
    id: string;
    owner: string;
    lane: LaneQuery;
    rate: number;
    saved: string;
}

export interface MockViewAsClaims {
    act: { sub: string; name: string };
    vas: ViewAsClaims;
    exp: number;
}

export type MockTicketSeed = Omit<MockTicket, "updated" | "createdAt" | "firstResponseAt" | "version"> & { minutesAgo: number; respondedMinutesAgo: number | null };
