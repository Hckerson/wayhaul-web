import { HTTP_STATUS } from "@/lib/constants";
import type { OnboardingTaskDto } from "@/lib/contract/schemas";
import { MOCK_FACILITIES } from "@/lib/data/mocks/facilities";
import { FREIGHT_MESSAGES, withCaller } from "@/lib/mocks/freight-access";
import { freightStore } from "@/lib/mocks/freight-store";
import { fail, ok } from "@/lib/mocks/http";
import { mockStore } from "@/lib/mocks/store";

export const shipperOnboarding = withCaller(({ path }, _params, { organisation, side }) => {
    if (!organisation || side !== "shipper") return fail(HTTP_STATUS.forbidden, FREIGHT_MESSAGES.signedOut, path);
    const members = [...mockStore().memberships.values()].filter((member) => member === organisation).length;
    const tasks: OnboardingTaskDto[] = [
        { id: "quote", done: [...freightStore().loads.values()].some((load) => load.shipper === organisation) },
        { id: "invite", done: members > 1 },
        { id: "facility", done: Object.values(MOCK_FACILITIES).some((facility) => facility.organisation === organisation) },
    ];
    return ok(HTTP_STATUS.ok, { tasks, complete: tasks.every(({ done }) => done) });
});
