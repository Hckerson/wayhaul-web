"use client";
import Link from "next/link";
import ProfileAvatar from "@/components/common/profile-avatar";
import ProfileDetails from "@/components/common/profile-details";
import ProfileEmail from "@/components/common/profile-email";
import SectionFailure from "@/components/common/section-failure";
import Skeleton from "@/components/ui/skeleton";
import { appRoutes } from "@/lib/app-routes";
import { QUIET_LINK } from "@/lib/auth/constants";
import { PROFILE_COPY } from "@/lib/data/profile/copy";
import { useProfile } from "@/lib/hooks/use-profile";
import { failureFrom } from "@/lib/utils/action-result";

export default function ProfileBoard() {
    const query = useProfile();
    const profile = query.data;

    if (!profile) {
        return query.isError ? <SectionFailure label={PROFILE_COPY.details.label} failure={failureFrom(query.error)} onRetry={() => void query.refetch()} /> : <Skeleton lines={6} />;
    }

    return (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
            <div className="flex min-w-0 flex-col gap-4">
                <ProfileDetails key={profile.id} profile={profile} />
                <ProfileEmail profile={profile} />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
                <ProfileAvatar profile={profile} />
                <p className="text-text-secondary border-border border-l-2 pl-3 text-xs">
                    {PROFILE_COPY.settings}{" "}
                    <Link href={appRoutes.settings()} className={QUIET_LINK}>
                        {PROFILE_COPY.settingsLink}
                    </Link>
                </p>
            </div>
        </div>
    );
}
