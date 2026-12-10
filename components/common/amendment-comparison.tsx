import AmendmentTerms from "@/components/common/amendment-terms";
import Disclosure from "@/components/ui/disclosure";
import Panel from "@/components/ui/panel";
import type { AmendmentDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import { isChanged } from "@/lib/loads/amendments";
import { pluralize } from "@/lib/utils/plural";

interface Props {
    amendment: AmendmentDto;
}

const { comparison: copy } = AMENDMENT_COPY;

export default function AmendmentComparison({ amendment }: Props) {
    const changed = amendment.terms.filter(isChanged);
    const unchanged = amendment.terms.filter((term) => !isChanged(term));

    return (
        <Panel label={copy.label} flush aside={<span className="haulr-label text-text-secondary">{pluralize(changed.length, copy.changedCount)}</span>}>
            <AmendmentTerms terms={changed} caption={copy.caption} />
            {unchanged.length ? (
                <div className="border-border border-t px-4">
                    <Disclosure title={pluralize(unchanged.length, copy.unchanged)} className="border-b-0">
                        <AmendmentTerms terms={unchanged} caption={copy.unchangedCaption} />
                    </Disclosure>
                </div>
            ) : null}
        </Panel>
    );
}
