import type { z } from "zod";
import type { AuthResponseUserDto } from "@/lib/contract/schemas";
import type { ActionFailure } from "@/lib/types/api";
import type { RoleKey } from "@/lib/types/enums";
import type { SessionViewAs } from "@/lib/types/support";
import type { SessionPayload } from "@/lib/utils/verify-session-token";
import type { mfaAnswerSchema, mfaStatusSchema, sessionWindowSchema } from "@/lib/validations/auth";

export type AccountSide = "shipper" | "carrier";

export type SignInField = "email" | "password";

export type AccountField = "side" | "fullName" | "email" | "password" | "confirm" | "consent" | "code";

export type MfaMethod = "totp" | "backup";

export type MfaAnswer = z.infer<typeof mfaAnswerSchema>;

export type MfaStatus = z.infer<typeof mfaStatusSchema>["data"];

export type MfaFailure = ActionFailure & { attemptsRemaining?: number };

export type MfaResult = { ok: true; data: null } | MfaFailure;

export type SessionReply = { user: AuthResponseUserDto } | { challenge: true };

export type ManifestField = "fullName" | "email" | "password";

export type SignInStep = "email" | "password";

export type RegisterStep = "side" | "details";

export type ResetStep = "email" | "sent";

export type ResetField = "password" | "confirm";

export type VerifyStatus = "inbox" | "verifying" | "verified" | "already" | "expired" | "failed";

export type OutcomeTone = "accent" | "pending" | "error";

export interface VerifyView {
    tone: OutcomeTone;
    title: readonly string[];
    lead: string;
    label: string;
    body: string;
}

export type AuthSignal = "origin" | "midway" | "pending" | "arrived" | "held";

export interface SystemView {
    code: string;
    label: string;
    status: Record<AuthSignal, string>;
    title: readonly string[];
    lead: string;
    outcome: { label: string; body: string };
}

export interface AuthLink {
    id: string;
    label: string;
    href: string;
}

export interface FormProblem<F extends string = AccountField> {
    field?: F;
    message: string;
    links?: readonly AuthLink[];
}

export interface Credentials {
    email: string;
    password: string;
}

export interface AccountDraft {
    side: AccountSide | null;
    fullName: string;
    email: string;
    password: string;
    consent: boolean;
}

export type LanePoint = [number, number];

export interface LaneHub {
    code: string;
    at: LanePoint;
    stop: boolean;
    major: boolean;
}

export interface LaneRun {
    d: string;
    dash: number;
    duration: number;
    delay: number;
}

export interface LaneArtData {
    width: number;
    height: number;
    route: string;
    points: LanePoint[];
    times: readonly number[];
    roads: string;
    traffic: LaneRun[];
    hubs: LaneHub[];
    midway: number;
}

export interface LaneTag {
    title: string;
    route: string;
    status: Record<AuthSignal, string>;
    rolling: string;
}

export type SessionUser = Pick<SessionPayload, "email" | "role"> & { id: string; roles: RoleKey[]; viewAs: SessionViewAs | null } & SessionWindow;

export type SessionWindow = z.infer<typeof sessionWindowSchema>;
