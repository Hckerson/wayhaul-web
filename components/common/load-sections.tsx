import clsx from "clsx";
import type { ReactNode } from "react";

interface Props {
    amendment?: ReactNode;
    actions: ReactNode;
    coverage: ReactNode;
    assignment: ReactNode;
    tracking: ReactNode;
    share: ReactNode;
    stops: ReactNode;
    money: ReactNode;
    documents: ReactNode;
    claims?: ReactNode;
    timeline: ReactNode;
    conversation?: ReactNode;
}

const SLOT = "flex flex-col gap-4 empty:hidden";
const COLUMN = "contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4";

export default function LoadSections({ amendment, actions, coverage, assignment, tracking, share, stops, money, documents, claims, timeline, conversation }: Props) {
    return (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
            <div className={COLUMN}>
                <div className={clsx(SLOT, "order-3")}>{tracking}</div>
                <div className={clsx(SLOT, "order-8")}>{timeline}</div>
                <div className={clsx(SLOT, "order-9")}>{conversation}</div>
            </div>
            <div className={COLUMN}>
                <div className={clsx(SLOT, "order-1")}>{amendment}</div>
                <div className={clsx(SLOT, "order-1")}>{actions}</div>
                <div className={clsx(SLOT, "order-2")}>{coverage}</div>
                <div className={clsx(SLOT, "order-2")}>{assignment}</div>
                <div className={clsx(SLOT, "order-4")}>{share}</div>
                <div className={clsx(SLOT, "order-5")}>{stops}</div>
                <div className={clsx(SLOT, "order-6")}>{money}</div>
                <div className={clsx(SLOT, "order-7")}>{documents}</div>
                <div className={clsx(SLOT, "order-7")}>{claims}</div>
            </div>
        </div>
    );
}
