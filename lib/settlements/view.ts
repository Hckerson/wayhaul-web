import { SETTLEMENT_SORTS } from "@/lib/settlements/constants";
import type { SettlementListParams, TableSort } from "@/lib/types";
import { UI_LOCALE } from "@/lib/ui/constants";

type SettlementSort = NonNullable<SettlementListParams["sort"]>;

const arrival = new Intl.DateTimeFormat(UI_LOCALE, { weekday: "short", hour: "numeric", minute: "2-digit" });

export const arrivalText = (iso: string) => arrival.format(Date.parse(iso));

export const settlementTableSort = (sort: SettlementSort | null): TableSort | undefined =>
    sort ? { column: "expected", direction: sort.startsWith("-") ? "descending" : "ascending" } : undefined;

export const settlementSort = ({ direction }: TableSort): SettlementSort | null => SETTLEMENT_SORTS.find((sort) => sort === (direction === "descending" ? "-expected" : "expected")) ?? null;
