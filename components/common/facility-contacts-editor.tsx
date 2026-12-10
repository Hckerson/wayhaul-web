"use client";
import { nanoid } from "nanoid";
import { Add, TrashCan } from "@carbon/icons-react";
import Button from "@/components/ui/button";
import IconButton from "@/components/ui/icon-button";
import Input from "@/components/ui/input";
import { FACILITY_EDITOR_COPY } from "@/lib/data/facilities/copy";
import { FACILITY } from "@/lib/facilities/constants";
import { facilityFieldId } from "@/lib/facilities/view";
import type { FacilityForm } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    contacts: FacilityForm["contacts"];
    onChange: (contacts: FacilityForm["contacts"]) => void;
}

type Field = "name" | "role" | "phone" | "email";

const copy = FACILITY_EDITOR_COPY;
const FIELDS: readonly { field: Field; label: string; type: string }[] = [
    { field: "name", label: copy.contactName, type: "text" },
    { field: "role", label: copy.contactRole, type: "text" },
    { field: "phone", label: copy.contactPhone, type: "tel" },
    { field: "email", label: copy.contactEmail, type: "email" },
];

export default function FacilityContactsEditor({ contacts, onChange }: Props) {
    const set = (key: string, field: Field, value: string) => onChange(contacts.map((contact) => (contact.key === key ? { ...contact, [field]: value } : contact)));

    return (
        <div className="flex flex-col gap-3">
            {contacts.map((contact) => (
                <div key={contact.key} className="border-border flex items-start gap-2 border-t pt-3 first:border-t-0 first:pt-0">
                    <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                        {FIELDS.map(({ field, label, type }) => (
                            <Input
                                key={field}
                                id={facilityFieldId(`contact-${contact.key}-${field}`)}
                                type={type}
                                size="sm"
                                aria-label={label}
                                placeholder={label}
                                value={contact[field]}
                                onChange={(event) => set(contact.key, field, event.target.value)}
                            />
                        ))}
                    </div>
                    <IconButton
                        label={fillTemplate(copy.removeContact, { name: contact.name.trim() || copy.contactFallback })}
                        icon={TrashCan}
                        tone="ghost"
                        size="sm"
                        onPress={() => onChange(contacts.filter((item) => item.key !== contact.key))}
                    />
                </div>
            ))}
            <Button
                tone="outline"
                size="sm"
                icon={Add}
                className="self-start"
                disabledReason={contacts.length >= FACILITY.contacts ? fillTemplate(copy.contactLimit, { max: String(FACILITY.contacts) }) : undefined}
                onPress={() => onChange([...contacts, { key: nanoid(6), name: "", role: "", phone: "", email: "" }])}
            >
                {copy.addContact}
            </Button>
        </div>
    );
}
