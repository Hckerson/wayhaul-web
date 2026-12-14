import { API_MOCKS } from "@/lib/constants";
import type { ProcessorStatus } from "@/lib/types";

export const PROCESSOR = {
    standIn: API_MOCKS,
    failCard: "4000000000000002",
    cardPattern: /^\d{15,16}$/,
    expiryPattern: /^(0[1-9]|1[0-2])\/(\d{2})$/,
    cvcPattern: /^\d{3,4}$/,
    routingPattern: /^\d{9}$/,
    accountPattern: /^\d{4,17}$/,
} as const;

const BRANDS: Record<string, string> = {
    "3": "amex",
    "4": "visa",
    "5": "mastercard",
    "6": "discover",
};

const digits = (value: string) => value.replace(/[\s-]/g, "");

const expiryValid = (expiry: string) => {
    const match = PROCESSOR.expiryPattern.exec(expiry.trim());
    if (!match) return false;
    const now = new Date();
    const year = 2000 + Number(match[2]);
    return year > now.getFullYear() || (year === now.getFullYear() && Number(match[1]) >= now.getMonth() + 1);
};

export const standInCard = (number: string, expiry: string, cvc: string) => {
    const card = digits(number);
    const invalid = {
        number: !PROCESSOR.cardPattern.test(card),
        expiry: !expiryValid(expiry),
        cvc: !PROCESSOR.cvcPattern.test(cvc.trim()),
    };
    if (invalid.number || invalid.expiry || invalid.cvc) return { invalid, methodId: null };
    const outcome: ProcessorStatus = card === PROCESSOR.failCard ? "failed" : "verified";
    return {
        invalid,
        methodId: `pm_card_${BRANDS[card[0]] ?? "card"}_${card.slice(-4)}_${outcome}`,
    };
};

export const standInBank = (routing: string, account: string, authorised: boolean) => {
    const number = digits(account);
    const invalid = {
        routing: !PROCESSOR.routingPattern.test(digits(routing)),
        account: !PROCESSOR.accountPattern.test(number),
        authorised: !authorised,
    };
    if (invalid.routing || invalid.account || invalid.authorised) return { invalid, methodId: null };
    return { invalid, methodId: `pm_ach_bank_${number.slice(-4)}_verifying` };
};

export const methodStatus = (status: "verified" | "pendingVerification" | "failed"): ProcessorStatus => (status === "pendingVerification" ? "verifying" : status);
