"use client";
import { useState } from "react";
import ErrorSummary from "@/components/common/error-summary";
import ProfileConflictDialog from "@/components/common/profile-conflict-dialog";
import Button from "@/components/ui/button";
import Field from "@/components/ui/field";
import Input from "@/components/ui/input";
import Panel from "@/components/ui/panel";
import { useAnnounce } from "@/components/providers/announcer-provider";
import type { ProfileDto } from "@/lib/contract/schemas";
import { PROFILE_COPY } from "@/lib/data/profile/copy";
import { useUpdateProfile } from "@/lib/hooks/use-profile";
import { PROFILE } from "@/lib/profile/constants";
import { roleLabels } from "@/lib/profile/view";
import type { FormProblem, ProfileField, ProfileValues } from "@/lib/types";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";
import { pluralize } from "@/lib/utils/plural";
import { profileNameSchema, profilePhoneSchema } from "@/lib/validations/profile";

interface Props {
    profile: ProfileDto;
}

const copy = PROFILE_COPY.details;
const FIELDS: readonly ProfileField[] = ["fullName", "phoneNumber"];
const fieldId = (field: ProfileField) => `profile-${field}`;
const valuesOf = (profile: ProfileDto): ProfileValues => ({ fullName: profile.fullName, phoneNumber: profile.phoneNumber ?? "" });

const problemOf = (field: ProfileField, values: ProfileValues): FormProblem<ProfileField> | null => {
    const value = values[field].trim();
    const valid = field === "fullName" ? profileNameSchema.safeParse(value).success : value === "" || profilePhoneSchema.safeParse(value).success;
    return valid ? null : { field, message: copy.errors[field] };
};

export default function ProfileDetails({ profile }: Props) {
    const update = useUpdateProfile();
    const announce = useAnnounce();
    const [values, setValues] = useState(() => valuesOf(profile));
    const [touched, setTouched] = useState<ProfileField[]>([]);
    const [attempt, setAttempt] = useState(0);
    const [conflict, setConflict] = useState(false);
    const [failure, setFailure] = useState<string | null>(null);
    const managed = profile.managedBy !== null;
    const shown = (attempt > 0 ? FIELDS : touched).map((field) => problemOf(field, values)).filter((problem) => problem !== null);
    const errorOf = (field: ProfileField) => shown.find((problem) => problem.field === field)?.message;
    const dirty = values.fullName.trim() !== profile.fullName || values.phoneNumber.trim() !== (profile.phoneNumber ?? "");

    const save = (version: number) => {
        setFailure(null);
        update.mutate(
            { ...(managed ? {} : { fullName: values.fullName.trim() }), phoneNumber: values.phoneNumber.trim() || null, version },
            {
                onSuccess: (next) => {
                    setConflict(false);
                    setValues(valuesOf(next));
                    announce({ message: copy.saved });
                },
                onError: (error) => {
                    const known = failureFrom(error);
                    if (known?.errorClass === "precondition") return setConflict(true);
                    setFailure(known ? errorMessage(known) : null);
                },
            },
        );
    };

    const submit = () => {
        setAttempt((count) => count + 1);
        if (FIELDS.some((field) => problemOf(field, values))) return;
        if (!dirty) return setFailure(copy.unchanged);
        save(profile.version);
    };

    const set = (field: ProfileField) => (value: string) => setValues((current) => ({ ...current, [field]: value }));
    const blur = (field: ProfileField) => () => setTouched((current) => (current.includes(field) ? current : [...current, field]));

    return (
        <Panel label={copy.label} aside={<span className="text-text-muted text-xs">{fillTemplate(copy.updated, { time: dateFormatter(profile.updatedAt, PROFILE.timeFormat) })}</span>}>
            <form
                noValidate
                onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                }}
                className="flex flex-col gap-4"
            >
                <ErrorSummary problems={attempt > 0 ? shown : []} attempt={attempt} heading={copy.heading} count={pluralize(shown.length, copy.count)} fieldId={fieldId} />
                <Field id={fieldId("fullName")} label={copy.name} hint={managed ? fillTemplate(copy.managed, { provider: profile.managedBy ?? "" }) : copy.nameHint} error={errorOf("fullName")}>
                    {(control) => <Input {...control} autoComplete="name" readOnly={managed} value={values.fullName} onChange={(event) => set("fullName")(event.target.value)} onBlur={blur("fullName")} />}
                </Field>
                <Field id={fieldId("phoneNumber")} label={copy.phone} hint={profile.phoneNumber ? copy.phoneHint : copy.phoneEmpty} error={errorOf("phoneNumber")}>
                    {(control) => <Input {...control} type="tel" autoComplete="tel" value={values.phoneNumber} onChange={(event) => set("phoneNumber")(event.target.value)} onBlur={blur("phoneNumber")} className="max-w-64" />}
                </Field>
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                    <div className="flex flex-col gap-0.5">
                        <dt className="haulr-label text-text-muted">{copy.role}</dt>
                        <dd className="text-text">{roleLabels(profile.roles)}</dd>
                    </div>
                    <div className="flex flex-col gap-0.5">
                        <dt className="haulr-label text-text-muted">{copy.organisation}</dt>
                        <dd className="text-text">{profile.organisation?.name ?? copy.noOrganisation}</dd>
                    </div>
                </dl>
                {failure ? (
                    <p role="alert" className="text-text-secondary text-xs">
                        {failure}
                    </p>
                ) : null}
                <Button type="submit" tone="ink" size="sm" className="self-start" pending={update.isPending && !conflict} pendingLabel={copy.saving}>
                    {copy.save}
                </Button>
            </form>
            <ProfileConflictDialog
                isOpen={conflict}
                saved={profile}
                mine={values}
                pending={update.isPending}
                onReapply={() => save(profile.version)}
                onDiscard={() => {
                    setConflict(false);
                    setValues(valuesOf(profile));
                }}
            />
        </Panel>
    );
}
