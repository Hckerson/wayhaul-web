import VettingSignal from "@/components/common/vetting-signal";
import Panel from "@/components/ui/panel";
import { vettingTime } from "@/lib/compliance/view";
import type { CarrierVettingDto } from "@/lib/contract/schemas";
import { VETTING_COPY } from "@/lib/data/compliance/copy";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    vetting: CarrierVettingDto;
}

const copy = VETTING_COPY.signals;

export default function VettingSignals({ vetting }: Props) {
    const date = vettingTime(vetting.signalsComputedAt);

    return (
        <Panel label={copy.label}>
            {vetting.signals.length ? (
                <>
                    <p className="text-text-muted text-xs">{fillTemplate(copy.computed, { date })}</p>
                    <ul className="flex flex-col">
                        {vetting.signals.map((signal) => (
                            <VettingSignal key={signal.id} carrierId={vetting.carrier.id} signal={signal} />
                        ))}
                    </ul>
                </>
            ) : (
                <p className="text-text-secondary text-xs">{fillTemplate(copy.none, { date })}</p>
            )}
        </Panel>
    );
}
