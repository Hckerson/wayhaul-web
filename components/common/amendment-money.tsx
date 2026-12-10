import Panel from "@/components/ui/panel";
import type { AmendmentDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import { moneyWords } from "@/lib/loads/amendments";
import { formatMoney } from "@/lib/utils/currency";

interface Props {
    amendment: AmendmentDto;
}

const { money: copy } = AMENDMENT_COPY;

export default function AmendmentMoney({ amendment }: Props) {
    const { currency } = amendment;
    const sides = [
        { id: "carrier", label: copy.carrierPay, change: amendment.carrierPay },
        { id: "shipper", label: copy.shipperPrice, change: amendment.shipperPrice },
    ].flatMap(({ change, ...side }) => (change ? [{ ...side, change }] : []));

    if (!sides.length) return null;

    return (
        <Panel label={copy.label}>
            {sides.map(({ id, label, change }) => (
                <div key={id} className="border-border flex flex-col gap-2 not-first:border-t not-first:pt-3">
                    <p className="haulr-label text-text-muted">{label}</p>
                    <dl className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                            <dt className="text-text-muted text-xs">{copy.before}</dt>
                            <dd className="text-text-secondary font-mono text-sm tabular-nums">{formatMoney(change.beforeCents, currency)}</dd>
                        </div>
                        <div className="flex flex-col gap-1">
                            <dt className="text-text-muted text-xs">{copy.after}</dt>
                            <dd className="text-text font-mono text-base tabular-nums">{formatMoney(change.afterCents, currency)}</dd>
                        </div>
                    </dl>
                    <p className="text-text-secondary text-xs">{moneyWords(label, change, currency)}</p>
                </div>
            ))}
        </Panel>
    );
}
