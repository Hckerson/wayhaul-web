"use client";
import { useRouter } from "next/navigation";
import RadioGroup from "@/components/ui/radio-group";
import { appRoutes } from "@/lib/app-routes";
import { claimFieldId } from "@/lib/claims/filing";
import type { ClaimEligibilityDto } from "@/lib/contract/schemas";
import { CLAIM_FILING_COPY } from "@/lib/data/claims/filing-copy";
import type { ChoiceOption } from "@/lib/types";
import { formatMoney } from "@/lib/utils/currency";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

interface Props {
    eligibility: ClaimEligibilityDto;
    value: string | null;
}

const copy = CLAIM_FILING_COPY.subject;
const WHOLE = "whole";

export default function ClaimSubjectField({ eligibility, value }: Props) {
    const router = useRouter();
    const options: ChoiceOption<string>[] = [
        { value: WHOLE, label: copy.whole, detail: copy.wholeDetail },
        ...eligibility.subjects.map((subject) => {
            const open = eligibility.openClaims.find((claim) => claim.itemId === subject.itemId);
            return {
                value: subject.itemId,
                label: fillTemplate(copy.item, { label: subject.label, amount: formatMoney(subject.amountCents, eligibility.currency) }),
                detail: subject.recordId,
                disabledReason: open ? fillTemplate(CLAIM_FILING_COPY.open, { id: open.id }) : undefined,
            };
        }),
    ];

    return (
        <RadioGroup
            id={claimFieldId("subject")}
            legend={copy.legend}
            options={options}
            value={value ?? WHOLE}
            onChange={(next) => router.replace(`${appRoutes.newClaim()}${queryString({ load: eligibility.loadId, item: next === WHOLE ? undefined : next })}`, { scroll: false })}
        />
    );
}
