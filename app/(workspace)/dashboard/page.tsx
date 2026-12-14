import { redirect } from "next/navigation";
import AuthLinks from "@/components/auth/auth-links";
import SignedIn from "@/components/auth/signed-in";
import { requireUser } from "@/lib/auth/guards";
import { onboardingHome } from "@/lib/auth/onboarding-home";
import { roleHome } from "@/lib/auth/role-home";
import { HOLDING_COPY } from "@/lib/data/auth/dashboard";

const { footer } = HOLDING_COPY;

export default async function DashboardPage() {
    const { roles } = await requireUser();
    const home = (await onboardingHome(roles)) ?? roleHome(roles);
    if (home) redirect(home);
    return <SignedIn footer={<AuthLinks label={footer.label} links={footer.links} />} />;
}
