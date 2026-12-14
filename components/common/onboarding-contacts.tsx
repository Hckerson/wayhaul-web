"use client";
import { Add, TrashCan } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import FieldError from "@/components/ui/field-error";
import IconButton from "@/components/ui/icon-button";
import Input from "@/components/ui/input";
import { BILLING_COPY } from "@/lib/data/onboarding/step-copy";
import { ONBOARDING } from "@/lib/onboarding/constants";
import { blankContact, stepFieldId } from "@/lib/onboarding/view";
import type { ContactForm } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    contacts: readonly ContactForm[];
    error?: string;
    fieldId?: string;
    onChange: (contacts: ContactForm[]) => void;
}

const copy = BILLING_COPY;
const FIELDS = [
    {
        key: "name",
        label: copy.contactName,
        autoComplete: "name",
        type: "text",
    },
    {
        key: "email",
        label: copy.contactEmail,
        autoComplete: "email",
        type: "email",
    },
    {
        key: "phone",
        label: copy.contactPhone,
        autoComplete: "tel",
        type: "tel",
    },
] as const;

export default function OnboardingContacts({ contacts, error, fieldId = stepFieldId("billing", "contacts"), onChange }: Props) {
    const edit = (key: string, field: (typeof FIELDS)[number]["key"], value: string) =>
        onChange(
            contacts.map((contact) => {
                if (contact.key !== key) return contact;
                const next = { ...contact };
                next[field] = value;
                return next;
            }),
        );

    return (
        <fieldset id={fieldId} tabIndex={-1} className="flex flex-col gap-3 outline-none">
            <legend className="haulr-label text-text-muted mb-1">{copy.contacts}</legend>
            <p className="text-text-muted -mt-1 text-xs">{copy.contactsHint}</p>
            {contacts.map((contact, index) => (
                <div key={contact.key} className="grid items-end gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                    {FIELDS.map(({ key, label, autoComplete, type }) => (
                        <label key={key} className="flex flex-col gap-1 text-xs">
                            <span className="text-text-secondary">{label}</span>
                            <Input type={type} autoComplete={autoComplete} invalid={Boolean(error)} value={contact[key]} onChange={(event) => edit(contact.key, key, event.target.value)} />
                        </label>
                    ))}
                    <IconButton
                        icon={TrashCan}
                        label={fillTemplate(copy.removeContact, {
                            index: String(index + 1),
                        })}
                        isDisabled={contacts.length === 1}
                        onPress={() => onChange(contacts.filter((item) => item.key !== contact.key))}
                    />
                </div>
            ))}
            {error ? <FieldError id={fieldId} message={error} /> : null}
            {contacts.length < ONBOARDING.maxContacts ? (
                <div>
                    <Button tone="quiet" size="sm" icon={Add} onPress={() => onChange([...contacts, blankContact()])}>
                        {copy.addContact}
                    </Button>
                </div>
            ) : null}
        </fieldset>
    );
}
