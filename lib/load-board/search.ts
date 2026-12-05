import { appRoutes } from "@/lib/app-routes";
import { LOAD_BOARD_COPY } from "@/lib/data/load-board/copy";
import { LOAD_COPY } from "@/lib/data/loads/copy";
import { EQUIPMENT_TYPES } from "@/lib/enums/equipment-type";
import { LOAD_BOARD } from "@/lib/load-board/constants";
import type { BoardSearch, BoardView, LoadBoardQuery } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { internalPath } from "@/lib/utils/internal-path";
import { queryString } from "@/lib/utils/query-string";
import { loadBoardQuerySchema } from "@/lib/validations/load-board";

type Search = Record<string, string | string[] | undefined>;

const FIELDS = ["origin", "originRadius", "destination", "destinationRadius", "from", "to", "equipment", "minRate", "minRpm", "maxWeight"] as const;

const single = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export const parseBoardSearch = (search: Search): BoardSearch => {
    const raw = Object.fromEntries(FIELDS.flatMap((field) => (single(search[field]) ? [[field, single(search[field])]] : [])));
    const parsed = loadBoardQuerySchema.safeParse(raw);
    const next = internalPath(single(search.next), "");
    return { query: parsed.success ? parsed.data : {}, view: single(search.view) === "map" ? "map" : "list", next: next || null, saved: single(search.saved) ?? null };
};

export const boardHref = (query: LoadBoardQuery, view: BoardView, next: string | null, saved: string | null = null) =>
    `${appRoutes.loadBoard()}${queryString({ ...criteriaOf(query), view: view === "map" ? view : undefined, next: next ?? undefined, saved: saved ?? undefined })}`;

export const criteriaOf = (query: LoadBoardQuery): LoadBoardQuery => ({ ...query, cursor: undefined, limit: undefined });

export const criteriaText = (query: LoadBoardQuery) => queryString(criteriaOf(query)).slice(1);

export const queryOfText = (text: string) => parseBoardSearch(Object.fromEntries(new URLSearchParams(text))).query;

export const activeFilters = (query: LoadBoardQuery) => FIELDS.filter((field) => query[field] !== undefined && !field.endsWith("Radius")).length;

export const equipmentOf = (equipment: string | undefined) => EQUIPMENT_TYPES.find((known) => known === equipment) ?? null;

export const searchSummary = ({ origin, originRadius, destination, equipment }: LoadBoardQuery) => {
    const { summary } = LOAD_BOARD_COPY.search;
    const kind = equipmentOf(equipment);
    return [
        origin ? `${origin} ${fillTemplate(summary.within, { miles: String(originRadius ?? LOAD_BOARD.radius.fallback) })}` : summary.anywhere,
        fillTemplate(summary.to, { place: destination ?? summary.anywhere }),
        kind ? LOAD_COPY.equipment[kind] : summary.any,
    ].join(" · ");
};
