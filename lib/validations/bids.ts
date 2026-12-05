import { z } from "zod";
import {
    bidApprovalDecisionDtoSchema,
    bidDtoSchema,
    bidListDtoSchema,
    bidResponseDtoSchema,
    bidResultDtoSchema,
    carrierBidDtoSchema,
    carrierBidResponseDtoSchema,
    myBidDtoSchema,
} from "@/lib/contract/schemas";
import { BIDDING } from "@/lib/bids/constants";
import { enveloped } from "@/lib/validations/freight";

const key = z.string().min(8).max(64);
const note = z.string().trim().max(BIDDING.noteMax).optional();
const cents = z.number().int().positive();
const moment = z.string().refine((value) => !Number.isNaN(Date.parse(value)));
const priced = ({ action, amountCents }: { action: string; amountCents?: number }) => action !== "counter" || amountCents !== undefined;

export const bidResponseSchema = bidResponseDtoSchema.extend({ amountCents: cents.optional(), reason: note, idempotencyKey: key }).refine(priced, { path: ["amountCents"] });

export const bidApprovalSchema = bidApprovalDecisionDtoSchema.extend({ reason: note, idempotencyKey: key });

export const carrierBidSchema = carrierBidDtoSchema.extend({ amountCents: cents, expiresAt: moment, note, idempotencyKey: key });

export const carrierBidResponseSchema = carrierBidResponseDtoSchema.extend({ amountCents: cents.optional(), note, idempotencyKey: key }).refine(priced, { path: ["amountCents"] });

export const bidListEnvelopeSchema = enveloped(bidListDtoSchema);
export const bidResultEnvelopeSchema = enveloped(bidResultDtoSchema);
export const bidEnvelopeSchema = enveloped(bidDtoSchema);
export const myBidEnvelopeSchema = enveloped(myBidDtoSchema);
