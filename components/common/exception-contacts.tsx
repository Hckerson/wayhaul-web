import Link from "next/link";
import type { ExceptionContactDto } from "@/lib/contract/schemas";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { fillTemplate } from "@/lib/utils/fill-template";

interface Props {
    contacts: readonly ExceptionContactDto[];
    loadHref: string;
}

const { context: copy } = EXCEPTION_COPY;

export default function ExceptionContacts({ contacts, loadHref }: Props) {
    return (
        <section className="border-border flex flex-col gap-2 border-t pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="haulr-label text-text-muted">{copy.contacts}</h3>
                <Link href={loadHref} className="text-text text-xs underline underline-offset-2">
                    {copy.message}
                </Link>
            </div>
            {contacts.length ? (
                <ul className="flex flex-col gap-2 text-xs">
                    {contacts.map((contact) => (
                        <li key={contact.party} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                            <span className="flex flex-col gap-0.5">
                                <span className="text-text-muted">{copy.parties[contact.party]}</span>
                                <span className="text-text">
                                    {contact.name} · {contact.organisation}
                                </span>
                            </span>
                            {contact.phone ? (
                                <a href={`tel:${contact.phone.replace(/\s/g, "")}`} aria-label={fillTemplate(copy.call, { name: contact.name })} className="text-text font-mono underline underline-offset-2">
                                    {contact.phone}
                                </a>
                            ) : (
                                <span className="text-text-muted">{copy.noPhone}</span>
                            )}
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-text-muted text-xs">{copy.noContacts}</p>
            )}
        </section>
    );
}
