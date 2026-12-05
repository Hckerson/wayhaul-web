"use client";
import Checkbox from "@/components/ui/checkbox";
import RadioGroup from "@/components/ui/radio-group";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { ALERT_CHANNELS } from "@/lib/saved/constants";
import type { AlertChannel, AlertSettings } from "@/lib/types";

interface Props {
    value: AlertSettings;
    onChange: (next: AlertSettings) => void;
    smsAvailable: boolean;
    error?: string;
}

const { alerts: copy } = SAVED_COPY;

export default function AlertFields({ value, onChange, smsAvailable, error }: Props) {
    const toggle = (channel: AlertChannel, on: boolean) =>
        onChange({ ...value, channels: on ? [...value.channels.filter((known) => known !== channel), channel] : value.channels.filter((known) => known !== channel) });

    return (
        <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
                <legend className="haulr-label text-text-muted mb-2">{copy.channels}</legend>
                {ALERT_CHANNELS.map((channel) => {
                    const locked = channel === "sms" && !smsAvailable;
                    return (
                        <Checkbox key={channel} isSelected={value.channels.includes(channel)} isDisabled={locked} invalid={Boolean(error)} onChange={(on) => toggle(channel, on)}>
                            <span className="flex flex-col">
                                <span className="text-text">{copy.channelLabels[channel]}</span>
                                {locked ? <span className="text-text-muted">{copy.smsLocked}</span> : null}
                            </span>
                        </Checkbox>
                    );
                })}
                {error ? (
                    <p role="alert" className="text-error text-xs">
                        {error}
                    </p>
                ) : null}
            </fieldset>
            <RadioGroup legend={copy.frequency} options={copy.frequencies} value={value.frequency} onChange={(frequency) => onChange({ ...value, frequency })} />
        </div>
    );
}
