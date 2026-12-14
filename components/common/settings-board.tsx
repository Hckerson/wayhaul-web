"use client";
import Link from "next/link";
import SectionFailure from "@/components/common/section-failure";
import SettingsMfa from "@/components/common/settings-mfa";
import SettingsPassword from "@/components/common/settings-password";
import SettingsPreferences from "@/components/common/settings-preferences";
import SettingsSessions from "@/components/common/settings-sessions";
import Panel from "@/components/ui/panel";
import Skeleton from "@/components/ui/skeleton";
import { appRoutes } from "@/lib/app-routes";
import { QUIET_LINK } from "@/lib/auth/constants";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";
import { useSecurity } from "@/lib/hooks/use-security";
import { failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";

export default function SettingsBoard() {
    const query = useSecurity();
    const security = query.data;
    const governed = security?.managedBy && !security.breakGlass ? security.managedBy : null;

    return (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start">
            <div className="flex min-w-0 flex-col gap-4">
                {!security ? (
                    query.isError ? (
                        <SectionFailure label={SETTINGS_COPY.mfa.label} failure={failureFrom(query.error)} onRetry={() => void query.refetch()} />
                    ) : (
                        <Skeleton lines={6} />
                    )
                ) : governed ? (
                    <Panel label={SETTINGS_COPY.password.label}>
                        <p className="text-text-secondary text-xs text-pretty">{fillTemplate(SETTINGS_COPY.managed, { provider: governed })}</p>
                    </Panel>
                ) : (
                    <>
                        <SettingsPassword security={security} />
                        <SettingsMfa security={security} />
                    </>
                )}
                <SettingsSessions mfa={security?.mfa.enabled ?? false} />
                <p className="text-text-secondary border-border border-l-2 pl-3 text-xs">
                    {SETTINGS_COPY.profileNote}{" "}
                    <Link href={appRoutes.profile()} className={QUIET_LINK}>
                        {SETTINGS_COPY.profileLink}
                    </Link>
                </p>
            </div>
            <SettingsPreferences />
        </div>
    );
}
