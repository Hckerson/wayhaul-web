import { jwtVerify, type JWTPayload } from "jose";
import { z } from "zod";
import { viewAsSessionDtoSchema } from "@/lib/contract/schemas";
import { MOCK_TOKEN_ALGORITHM, MOCK_TOKEN_SECRET } from "@/lib/mocks/session-token";
import type { MockViewAsClaims } from "@/lib/types";

const claimsSchema = z.object({
    act: z.object({ sub: z.string().min(1), name: z.string() }),
    vas: z.object({ ticket: z.string(), mode: viewAsSessionDtoSchema.shape.mode, member: z.string(), organisation: z.string() }),
    exp: z.number(),
});

export const viewAsClaimsOf = (payload: JWTPayload | undefined): MockViewAsClaims | null => {
    const parsed = claimsSchema.safeParse(payload);
    return parsed.success ? parsed.data : null;
};

export const viewAsOfToken = async (token: string | undefined) => {
    const verified = token ? await jwtVerify(token, MOCK_TOKEN_SECRET, { algorithms: [MOCK_TOKEN_ALGORITHM] }).catch(() => null) : null;
    return verified ? { claims: viewAsClaimsOf(verified.payload), subject: verified.payload.sub ?? null } : null;
};
