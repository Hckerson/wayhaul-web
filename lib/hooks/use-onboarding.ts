import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { applyForCredit, attachPaymentMethod, inviteMember, openSetupSession, saveBillingStep, saveCompanyStep, saveTeamStep } from "@/lib/actions/shipper-onboarding";
import { local } from "@/lib/api-client";
import { apiRoutes } from "@/lib/api-routes";
import type {
    AttachPaymentMethodDto,
    CreditApplicationInputDto,
    InviteMemberDto,
    OnboardingTeamInputDto,
    SetupSessionInputDto,
    ShipperBillingInputDto,
    ShipperCompanyInputDto,
    ShipperOnboardingDto,
} from "@/lib/contract/schemas";
import { ONBOARDING } from "@/lib/onboarding/constants";
import type { ProcessorSetup } from "@/lib/types";
import { READ_RETRY, unwrap } from "@/lib/utils/action-result";
import { onboardingEnvelopeSchema } from "@/lib/validations/dashboard";
import { shipperOnboardingEnvelopeSchema } from "@/lib/validations/onboarding";

export const onboardingKeys = {
    tasks: () => ["organization", "onboarding"] as const,
    shipper: (org: string | null) => ["organization", "onboarding", "shipper", org ?? "own"] as const,
};

export const useOnboarding = () =>
    useQuery({
        queryKey: onboardingKeys.tasks(),
        queryFn: async ({ signal }) => onboardingEnvelopeSchema.parse(await local.get(apiRoutes.onboarding(), { signal })).data,
        retry: false,
    });

const deciding = (data: ShipperOnboardingDto | undefined) => data?.billing.credit?.status === "pending";

export const useShipperOnboarding = (org: string | null) =>
    useQuery({
        queryKey: onboardingKeys.shipper(org),
        queryFn: async ({ signal }) => shipperOnboardingEnvelopeSchema.parse(await local.get(apiRoutes.shipperOnboarding(org ? { org } : undefined), { signal })).data,
        refetchInterval: ({ state }) => (deciding(state.data) ? ONBOARDING.creditPollMs : false),
        refetchIntervalInBackground: false,
        ...READ_RETRY,
    });

export const useOnboardingSteps = () => {
    const client = useQueryClient();
    const store = (data: ShipperOnboardingDto) => {
        client.setQueryData(onboardingKeys.shipper(null), data);
        return client.invalidateQueries({
            queryKey: onboardingKeys.tasks(),
            exact: true,
        });
    };
    const refresh = () => client.invalidateQueries({ queryKey: onboardingKeys.shipper(null) });
    const company = useMutation({
        mutationFn: async (input: ShipperCompanyInputDto) => unwrap(await saveCompanyStep(input)),
        onSuccess: store,
    });
    const billing = useMutation({
        mutationFn: async (input: ShipperBillingInputDto) => unwrap(await saveBillingStep(input)),
        onSuccess: store,
    });
    const credit = useMutation({
        mutationFn: async (input: CreditApplicationInputDto) => unwrap(await applyForCredit(input)),
        onSuccess: store,
    });
    const team = useMutation({
        mutationFn: async (input: OnboardingTeamInputDto) => unwrap(await saveTeamStep(input)),
        onSuccess: store,
    });
    return { company, billing, credit, team, refresh };
};

export const useMemberInvite = () =>
    useMutation({
        mutationFn: async (input: InviteMemberDto) => unwrap(await inviteMember(input)),
    });

export const usePaymentSetup = (methodTypes: SetupSessionInputDto["methodTypes"]): ProcessorSetup => ({
    open: useMutation({ mutationFn: async () => unwrap(await openSetupSession({ methodTypes })) }),
    attach: useMutation({ mutationFn: async (input: AttachPaymentMethodDto) => unwrap(await attachPaymentMethod(input)) }),
});
