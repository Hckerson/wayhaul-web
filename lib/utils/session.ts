import "server-only";
import { z } from "zod";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { backendFetch, readJson } from "@/lib/api-server";
import { authResponseDtoSchema } from "@/lib/contract/schemas";
import { HTTP_STATUS, MFA_CHALLENGE_MINUTES, MFA_COOKIE, SESSION_COOKIE, SESSION_MAX_AGE, SESSION_REQUIRED, VIEW_AS_ORIGIN_COOKIE } from "@/lib/constants";
import { routes } from "@/lib/contract/routes";
import { sessionWindowOf } from "@/lib/utils/session-user";
import {
    verifySessionToken,
    type SessionPayload,
} from "@/lib/utils/verify-session-token";
import { mfaChallengeSchema } from "@/lib/validations/auth";
import { cookieOptions } from "@/lib/utils/cookie-options";

const SECONDS_PER_MINUTE = 60;

const authEnvelopeSchema = z.object({
    data: authResponseDtoSchema.extend({ accessToken: z.string().min(1) }),
});


export const getSession = async (): Promise<SessionPayload | null> => {
    const token = (await cookies()).get(SESSION_COOKIE)?.value;
    return token ? await verifySessionToken(token) : null;
};

export const startSession = async (
    upstream: Response,
): Promise<NextResponse | null> => {
    const envelope = authEnvelopeSchema.safeParse(await readJson(upstream));
    if (!upstream.ok || !envelope.success) return null;

    const { user, accessToken } = envelope.data.data;
    const response = NextResponse.json({ user }, { status: upstream.status });
    response.cookies.set(SESSION_COOKIE, accessToken, cookieOptions(SESSION_MAX_AGE));
    return response;
};

export const startChallenge = async (upstream: Response): Promise<NextResponse | null> => {
    const reply = mfaChallengeSchema.safeParse(await readJson(upstream));
    if (!upstream.ok || !reply.success) return null;

    const response = NextResponse.json({ challenge: true }, { status: HTTP_STATUS.accepted });
    response.cookies.set(MFA_COOKIE, reply.data.data.challenge, cookieOptions(MFA_CHALLENGE_MINUTES * SECONDS_PER_MINUTE));
    return response;
};

export const readChallenge = async () => (await cookies()).get(MFA_COOKIE)?.value ?? null;

export const endChallenge = async () => {
    (await cookies()).delete(MFA_COOKIE);
};

export const openSession = async (body: unknown): Promise<boolean> => {
    const envelope = authEnvelopeSchema.safeParse(body);
    if (!envelope.success) return false;

    (await cookies()).set(SESSION_COOKIE, envelope.data.data.accessToken, cookieOptions(SESSION_MAX_AGE));
    return true;
};

export const completeChallenge = async (body: unknown): Promise<boolean> => {
    if (!(await openSession(body))) return false;

    (await cookies()).delete(MFA_COOKIE);
    return true;
};

export const refreshSession = async (): Promise<NextResponse> => {
    const upstream = await backendFetch(routes.authRefresh(), { method: "POST" });
    const envelope = authEnvelopeSchema.safeParse(await readJson(upstream));
    const token = upstream.ok && envelope.success ? envelope.data.data.accessToken : null;
    const session = token ? await verifySessionToken(token) : null;
    if (!token || !session) {
        return NextResponse.json({ message: SESSION_REQUIRED }, { status: upstream.ok ? HTTP_STATUS.badGateway : upstream.status });
    }

    const response = NextResponse.json(sessionWindowOf(session));
    response.cookies.set(SESSION_COOKIE, token, cookieOptions(SESSION_MAX_AGE));
    return response;
};

export const beginViewAs = async (accessToken: string) => {
    const jar = await cookies();
    const current = jar.get(SESSION_COOKIE)?.value;
    const session = current ? await verifySessionToken(current) : null;
    if (current && session && !session.act) jar.set(VIEW_AS_ORIGIN_COOKIE, current, cookieOptions(SESSION_MAX_AGE));
    jar.set(SESSION_COOKIE, accessToken, cookieOptions(SESSION_MAX_AGE));
};

export const finishViewAs = async () => {
    const jar = await cookies();
    const origin = jar.get(VIEW_AS_ORIGIN_COOKIE)?.value;
    const session = origin ? await verifySessionToken(origin) : null;
    if (origin && session) jar.set(SESSION_COOKIE, origin, cookieOptions(SESSION_MAX_AGE));
    else jar.delete(SESSION_COOKIE);
    jar.delete(VIEW_AS_ORIGIN_COOKIE);
};
