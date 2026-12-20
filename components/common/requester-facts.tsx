import StatusLabel from "@/components/ui/status-label";
import type { RequesterContextDto } from "@/lib/contract/schemas";
import { SUPPORT_CONSOLE_COPY } from "@/lib/data/support/console-copy";

interface Props {
    context: RequesterContextDto;
}

const copy = SUPPORT_CONSOLE_COPY.requester;

export default function RequesterFacts({ context }: Props) {
    const { user, organisation, standing, suspended } = context;
    const facts = [
        { term: copy.email, value: user?.email ?? "" },
        { term: copy.organisation, value: organisation ? organisation.name : copy.none },
        { term: copy.roles, value: user?.roles.join(", ") || copy.none },
    ];

    return (
        <div className="flex flex-col gap-3 text-sm">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
                {facts.map(({ term, value }) => (
                    <div key={term} className="contents">
                        <dt className="text-text-muted text-xs">{term}</dt>
                        <dd className="text-text break-words">{value}</dd>
                    </div>
                ))}
            </dl>
            <div className="flex flex-col gap-1">
                <span className="haulr-label text-text-muted">{copy.standing}</span>
                {standing.length === 0 && !suspended && organisation?.onboarded !== false ? (
                    <p className="text-text-secondary text-xs">{copy.goodStanding}</p>
                ) : (
                    <ul className="flex flex-wrap gap-2">
                        {suspended ? (
                            <li>
                                <StatusLabel label={copy.suspended} tone="danger" />
                            </li>
                        ) : null}
                        {standing.map((blocker) => (
                            <li key={blocker.id}>
                                <StatusLabel label={copy.blockers[blocker.type]} tone={blocker.severity === "blocking" ? "danger" : "warning"} />
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </div>
    );
}
