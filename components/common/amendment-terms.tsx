import clsx from "clsx";
import type { AmendmentTermDto } from "@/lib/contract/schemas";
import { AMENDMENT_COPY } from "@/lib/data/loads/amendment-copy";
import { isChanged, valueText } from "@/lib/loads/amendments";

interface Props {
    terms: readonly AmendmentTermDto[];
    caption: string;
}

const { comparison: copy } = AMENDMENT_COPY;
const CELL = "align-top sm:px-4 sm:py-2.5";
const HEAD = "haulr-label text-text-muted px-4 py-2 text-left font-normal";

export default function AmendmentTerms({ terms, caption }: Props) {
    return (
        <table className="w-full text-xs">
            <caption className="sr-only">{caption}</caption>
            <thead className="max-sm:sr-only">
                <tr className="border-border border-b">
                    <th scope="col" className={clsx(HEAD, "w-1/3")}>
                        {copy.term}
                    </th>
                    <th scope="col" className={HEAD}>
                        {copy.current}
                    </th>
                    <th scope="col" className={HEAD}>
                        {copy.proposed}
                    </th>
                </tr>
            </thead>
            <tbody>
                {terms.map((term) => {
                    const changed = isChanged(term);
                    return (
                        <tr key={term.id} className="border-border flex flex-col gap-1 border-b px-4 py-2.5 last:border-b-0 sm:table-row sm:p-0">
                            <th scope="row" className={clsx(CELL, "text-text text-left font-medium")}>
                                {term.label}
                            </th>
                            <td className={clsx(CELL, "text-text-secondary")}>
                                <span className="haulr-label text-text-muted sm:hidden">{copy.current} · </span>
                                {valueText(term, term.current)}
                            </td>
                            <td className={clsx(CELL, changed ? "text-text font-medium" : "text-text-secondary")}>
                                <span className="haulr-label text-text-muted sm:hidden">{copy.proposed} · </span>
                                {changed ? <span aria-hidden className="bg-accent mr-2 inline-block size-1.5 rounded-full align-middle" /> : null}
                                {valueText(term, term.proposed)}
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
