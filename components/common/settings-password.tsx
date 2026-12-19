"use client";
import { useState } from "react";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { SecurityDto } from "@/lib/contract/schemas";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";
import { useCapsLock } from "@/lib/hooks/use-caps-lock";
import { useChangePassword } from "@/lib/hooks/use-security";
import { SETTINGS } from "@/lib/settings/constants";
import { refusalText } from "@/lib/utils/refusal-text";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";
import { changePasswordSchema } from "@/lib/validations/settings";

interface Props {
    security: SecurityDto;
}

const copy = SETTINGS_COPY.password;

export default function SettingsPassword({ security }: Props) {
    const change = useChangePassword();
    const announce = useAnnounce();
    const caps = useCapsLock();
    const [open, setOpen] = useState(false);
    const [current, setCurrent] = useState("");
    const [next, setNext] = useState("");
    const [problem, setProblem] = useState<{ field: "current" | "next" | "form"; message: string } | null>(null);

    const reset = () => {
        setOpen(false);
        setCurrent("");
        setNext("");
        setProblem(null);
    };

    const submit = () => {
        const parsed = changePasswordSchema.safeParse({ currentPassword: current, newPassword: next });
        if (!parsed.success) {
            const issue = parsed.error.issues[0];
            const field = issue?.path[0] === "currentPassword" ? "current" : "next";
            return setProblem({ field, message: field === "current" ? copy.missing : issue?.message === "long" ? copy.long : copy.short });
        }
        setProblem(null);
        change.mutate(parsed.data, {
            onSuccess: () => {
                reset();
                announce({ message: copy.saved });
            },
            onError: (error) => setProblem({ field: "form", message: refusalText(error) ?? copy.short }),
        });
    };

    return (
        <Panel label={copy.label}>
            <div className="flex flex-col gap-3 text-sm">
                <p className="text-text-secondary text-xs">{security.passwordChangedAt ? fillTemplate(copy.changed, { time: dateFormatter(security.passwordChangedAt, SETTINGS.timeFormat) }) : copy.never}</p>
                {open ? (
                    <form
                        noValidate
                        aria-busy={change.isPending}
                        onSubmit={(event) => {
                            event.preventDefault();
                            submit();
                        }}
                        className="flex flex-col gap-3"
                    >
                        <input type="text" name="username" autoComplete="username" hidden readOnly />
                        <Field id="settings-current-password" label={copy.current} error={problem?.field === "current" ? problem.message : undefined}>
                            {(control) => <Input {...control} type="password" autoComplete="current-password" autoFocus value={current} onKeyUp={caps.track} onChange={(event) => setCurrent(event.target.value)} />}
                        </Field>
                        <Field id="settings-new-password" label={copy.next} hint={caps.on ? copy.caps : copy.rule} error={problem?.field === "next" ? problem.message : undefined}>
                            {(control) => <Input {...control} type="password" autoComplete="new-password" value={next} onKeyUp={caps.track} onChange={(event) => setNext(event.target.value)} />}
                        </Field>
                        {problem?.field === "form" ? (
                            <p role="alert" className="text-error text-xs">
                                {problem.message}
                            </p>
                        ) : null}
                        <div className="flex flex-wrap gap-2">
                            <Button type="submit" tone="ink" size="sm" pending={change.isPending} pendingLabel={copy.saving}>
                                {copy.save}
                            </Button>
                            <Button tone="ghost" size="sm" isDisabled={change.isPending} onPress={reset}>
                                {copy.cancel}
                            </Button>
                        </div>
                    </form>
                ) : (
                    <Button tone="outline" size="sm" className="self-start" onPress={() => setOpen(true)}>
                        {copy.change}
                    </Button>
                )}
            </div>
        </Panel>
    );
}
