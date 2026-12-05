"use client";
import clsx from "clsx";
import Link from "next/link";
import { CheckmarkFilled, RadioButton } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { useSession } from "@/components/providers/session-provider";
import { appRoutes } from "@/lib/app-routes";
import { QUIET_LINK } from "@/lib/auth/constants";
import { hasAnyRole } from "@/lib/auth/roles";
import type { OnboardingTaskDto } from "@/lib/contract/schemas";
import { SHIPPER_DASHBOARD_COPY } from "@/lib/data/dashboard/copy";
import { useGuideDismissal } from "@/lib/hooks/use-guide-dismissal";
import { useOnboarding } from "@/lib/hooks/use-onboarding";
import { fillTemplate } from "@/lib/utils/fill-template";

const { guide: copy } = SHIPPER_DASHBOARD_COPY;
const GUIDED = ["shipper.admin", "shipper.member"] as const;
const ROUTES: Partial<Record<OnboardingTaskDto["id"], string>> = { quote: appRoutes.rateEstimator() };

export default function ShipperSetupGuide() {
    const session = useSession();
    const onboarding = useOnboarding();
    const { hidden, hide } = useGuideDismissal(session?.id ?? "");
    const announce = useAnnounce();
    const tasks = onboarding.data?.tasks ?? [];

    if (!session || !hasAnyRole(session.roles, GUIDED) || hidden || !onboarding.data || onboarding.data.complete) return null;

    return (
        <Panel
            label={copy.label}
            aside={
                <Button
                    tone="link"
                    size="inline"
                    onPress={() => {
                        hide();
                        announce({ message: copy.hidden });
                    }}
                >
                    {copy.hide}
                </Button>
            }
        >
            <p className="text-text-secondary text-xs">{fillTemplate(copy.progress, { done: String(tasks.filter(({ done }) => done).length), total: String(tasks.length) })}</p>
            <ol className="grid gap-3 sm:grid-cols-3">
                {tasks.map(({ id, done }) => {
                    const href = ROUTES[id];
                    return (
                        <li key={id} className={clsx("border-border flex gap-3 border-l-2 py-1 pl-3", done && "opacity-60")}>
                            {done ? <CheckmarkFilled aria-hidden className="text-success mt-0.5 size-4 shrink-0" /> : <RadioButton aria-hidden className="text-accent mt-0.5 size-4 shrink-0" />}
                            <span className="flex flex-col gap-0.5 text-xs">
                                {href && !done ? (
                                    <Link href={href} className={`${QUIET_LINK} text-text text-sm`}>
                                        {copy.tasks[id].label}
                                    </Link>
                                ) : (
                                    <span className="text-text text-sm">{copy.tasks[id].label}</span>
                                )}
                                <span className="text-text-muted">{done ? copy.done : copy.tasks[id].detail}</span>
                            </span>
                        </li>
                    );
                })}
            </ol>
        </Panel>
    );
}
