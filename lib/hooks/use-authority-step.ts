import { useState } from "react";
import { useAnnounce } from "@/components/providers/announcer-provider";
import { CARRIER_ONBOARDING } from "@/lib/carrier-onboarding/constants";
import type { AuthorityRecordDto, CarrierOnboardingDto } from "@/lib/contract/schemas";
import { CARRIER_COPY } from "@/lib/data/carrier-onboarding/copy";
import type { CarrierFlow } from "@/lib/hooks/use-carrier-flow";
import { useAuthorityLookup, useCarrierSteps } from "@/lib/hooks/use-carrier-onboarding";
import { useFormProblems } from "@/lib/hooks/use-form-problems";
import { useSlow } from "@/lib/hooks/use-slow";
import { useStepSave } from "@/lib/hooks/use-step-save";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { fillTemplate } from "@/lib/utils/fill-template";
import { authorityQuerySchema } from "@/lib/validations/carrier-onboarding";

export type AuthorityField = "usdot" | "mc" | "legalName";
export type LookupOutcome = { kind: "found"; record: AuthorityRecordDto } | { kind: "notFound" | "down" | "taken" } | { kind: "other"; message: string } | null;

const copy = CARRIER_COPY.authority;

export function useAuthorityStep(flow: CarrierFlow, data: CarrierOnboardingDto) {
    const [numbers, setNumbers] = useState({ usdot: data.authority?.usdot ?? "", mc: data.authority?.mc ?? "" });
    const [legalName, setLegalName] = useState("");
    const [outcome, setOutcome] = useState<LookupOutcome>(null);
    const [manual, setManual] = useState(false);
    const lookup = useAuthorityLookup();
    const steps = useCarrierSteps();
    const save = useStepSave(flow, "authority");
    const checks = useFormProblems<AuthorityField>();
    const announce = useAnnounce();
    const looking = useSlow(lookup.isPending, CARRIER_ONBOARDING.slowLookupMs);
    const slow = useSlow(lookup.isPending, CARRIER_ONBOARDING.manualOfferMs);

    const edit = (field: "usdot" | "mc", value: string) => {
        setNumbers((current) => (field === "usdot" ? { ...current, usdot: value } : { ...current, mc: value }));
        setOutcome(null);
        checks.clear(field);
    };

    const runLookup = () => {
        const parsed = authorityQuerySchema.safeParse(numbers);
        if (!parsed.success) {
            const fields = new Set(parsed.error.issues.map(({ path }) => String(path[0])));
            return checks.fail((["usdot", "mc"] as const).filter((field) => fields.has(field)).map((field) => ({ field, message: copy.problems[field] })));
        }
        checks.reset();
        setManual(false);
        lookup.mutate(parsed.data, {
            onSuccess: (record) => {
                setOutcome({ kind: "found", record });
                announce({ message: fillTemplate(copy.found, { name: record.legalName }) });
            },
            onError: (cause) => {
                const failure = failureFrom(cause);
                const kind = failure?.errorClass === "not-found" ? "notFound" : failure?.errorClass === "unavailable" ? "down" : failure?.errorClass === "conflict" ? "taken" : null;
                setOutcome(kind ? { kind } : { kind: "other", message: failure ? errorMessage(failure) : copy.down });
            },
        });
    };

    const persist = (input: { manual: boolean; legalName: string | null }, version = data.version) => {
        save.begin();
        steps.authority.mutate(
            { version, usdot: numbers.usdot.trim(), mc: numbers.mc.trim(), ...input },
            {
                onSuccess: () => {
                    save.settle();
                    flow.advance("authority");
                },
                onError: save.fail,
            },
        );
    };

    const saveManual = () => {
        if (!legalName.trim()) return checks.fail([{ field: "legalName", message: copy.problems.legalName }]);
        if (!authorityQuerySchema.safeParse(numbers).success) return runLookup();
        persist({ manual: true, legalName: legalName.trim() });
    };

    return { numbers, edit, legalName, setLegalName, outcome, setOutcome, manual, setManual, lookup, looking, slow, checks, save, pending: steps.authority.isPending, runLookup, persist, saveManual };
}
