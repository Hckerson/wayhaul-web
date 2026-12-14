import type { ClaimEffectDto, ClaimPartyDto } from "@/lib/contract/schemas";

export type ClaimEffect = Omit<ClaimEffectDto, "recordId">;

export const claimEffects = (claimantSide: ClaimPartyDto["side"], amountCents: number): ClaimEffect[] =>
    claimantSide === "shipper"
        ? [
              { target: "invoice", direction: "credit", amountCents },
              { target: "settlement", direction: "debit", amountCents },
          ]
        : [{ target: "settlement", direction: "credit", amountCents }];

export const effectOn = (claimantSide: ClaimPartyDto["side"], amountCents: number, target: ClaimEffectDto["target"]) =>
    claimEffects(claimantSide, amountCents).find((effect) => effect.target === target) ?? null;
