import { PROFILE_COPY } from "@/lib/data/profile/copy";
import { ROLE_KEYS } from "@/lib/enums/role-key";

export const roleLabels = (roles: readonly string[]) =>
    roles
        .map((role) => {
            const known = ROLE_KEYS.find((key) => key === role);
            return known ? PROFILE_COPY.roles[known] : role;
        })
        .join(", ");
