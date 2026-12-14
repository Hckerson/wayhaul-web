import type { ClaimEffectDto, ClaimRowDto, ClaimSubjectDto, ClaimTurnDto } from "@/lib/contract/schemas";
import { CLAIMS_COPY as copy } from "@/lib/data/claims/copy";
import { formatMoney } from "@/lib/utils/currency";
import { CLAIMS } from "@/lib/claims/constants";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

export const claimDay = (iso: string) => dateFormatter(iso, CLAIMS.dayFormat);

const partyName = (row: Pick<ClaimRowDto, "claimant" | "respondent">, party: ClaimTurnDto["party"]) =>
    party === "finance" ? copy.turn.finance : party === "claimant" ? row.claimant.name : row.respondent.name;

export const turnText = (row: Pick<ClaimRowDto, "turn" | "claimant" | "respondent">) => {
    const { turn } = row;
    if (!turn) return copy.turn.closed;
    const deadline = claimDay(turn.deadline);
    return turn.mine ? fillTemplate(copy.turn.mine, { deadline }) : fillTemplate(copy.turn.theirs, { party: partyName(row, turn.party), deadline });
};

export const partiesText = (row: Pick<ClaimRowDto, "claimant" | "respondent">) => fillTemplate(copy.versus, { claimant: row.claimant.name, respondent: row.respondent.name });

export const subjectText = (subject: ClaimSubjectDto) => fillTemplate(copy.subject[subject.kind], { label: subject.label, record: subject.recordId });

export const effectText = (effect: ClaimEffectDto, currency: string) =>
    fillTemplate(copy.effects[effect.target][effect.direction], { record: effect.recordId, amount: formatMoney(effect.amountCents, currency) });

export const effectsText = (effects: readonly ClaimEffectDto[], currency: string) => (effects.length > 0 ? effects.map((effect) => effectText(effect, currency)).join(" ") : copy.noEffect);
