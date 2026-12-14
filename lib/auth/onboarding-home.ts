import "server-only";
import { backendFetch, readJson } from "@/lib/api-server";
import { appRoutes } from "@/lib/app-routes";
import { CAPABILITY_ROLES } from "@/lib/auth/capabilities";
import { hasAnyRole } from "@/lib/auth/roles";
import { routes } from "@/lib/contract/routes";
import type { RoleKey } from "@/lib/types";
import { standingEnvelopeSchema } from "@/lib/validations/billing";

const HOMES = {
    shipperOnboarding: { roles: CAPABILITY_ROLES.manageOnboarding, route: appRoutes.shipperOnboarding() },
    carrierOnboarding: { roles: CAPABILITY_ROLES.manageCarrierOnboarding, route: appRoutes.carrierOnboarding() },
} as const;

export const onboardingHome = async (roles: readonly RoleKey[]): Promise<string | null> => {
    if (!hasAnyRole(roles, [...HOMES.shipperOnboarding.roles, ...HOMES.carrierOnboarding.roles])) return null;
    const upstream = await backendFetch(routes.organisationsStanding()).catch(() => null);
    if (!upstream?.ok) return null;
    const standing = standingEnvelopeSchema.safeParse(await readJson(upstream));
    const blockers = standing.success ? standing.data.data.blockers : [];
    const home = blockers
        .flatMap(({ type, fix }) => (type === "onboardingIncomplete" && (fix === "shipperOnboarding" || fix === "carrierOnboarding") ? [HOMES[fix]] : []))
        .find((candidate) => hasAnyRole(roles, candidate.roles));
    return home?.route ?? null;
};
