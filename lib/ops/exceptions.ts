import type { ExceptionItemDto } from "@/lib/contract/schemas";
import { EXCEPTION_COPY } from "@/lib/data/ops/exception-copy";
import { EXCEPTION_SEVERITIES } from "@/lib/enums/exception-severity";
import { EXCEPTION_TYPES } from "@/lib/enums/exception-type";
import { EXCEPTION_AGES, EXCEPTION_OWNERS, EXCEPTION_PARAMS } from "@/lib/ops/constants";
import type { ExceptionFilters, ExceptionQuery } from "@/lib/types";
import { fillTemplate } from "@/lib/utils/fill-template";
import { queryString } from "@/lib/utils/query-string";

type Search = Record<string, string | string[] | undefined>;

export const NO_EXCEPTION_FILTERS: ExceptionFilters = { type: null, severity: null, owner: null, age: null };

const oneOf = <T extends string>(value: string | string[] | undefined, allowed: readonly T[]) => allowed.find((candidate) => candidate === value) ?? null;

export const parseExceptionSearch = (search: Search) => {
    const exception = search[EXCEPTION_PARAMS.exception];
    const filters: ExceptionFilters = {
        type: oneOf(search[EXCEPTION_PARAMS.type], EXCEPTION_TYPES),
        severity: oneOf(search[EXCEPTION_PARAMS.severity], EXCEPTION_SEVERITIES),
        owner: oneOf(search[EXCEPTION_PARAMS.owner], EXCEPTION_OWNERS),
        age: oneOf(search[EXCEPTION_PARAMS.age], EXCEPTION_AGES),
    };
    return { filters, exception: typeof exception === "string" && exception ? exception : null };
};

export const exceptionQuery = ({ type, severity, owner, age }: ExceptionFilters): ExceptionQuery => ({
    type: type ?? undefined,
    severity: severity ?? undefined,
    owner: owner ?? undefined,
    age: age ?? undefined,
});

export const exceptionSearch = (filters: ExceptionFilters, exception: string | null) => queryString({ ...exceptionQuery(filters), [EXCEPTION_PARAMS.exception]: exception ?? undefined });

export const exceptionsFiltered = (filters: ExceptionFilters) => Object.values(filters).some((value) => value !== null);

export const exceptionName = ({ type, loadId }: Pick<ExceptionItemDto, "type" | "loadId">) => fillTemplate(EXCEPTION_COPY.context.heading, { type: EXCEPTION_COPY.types[type], load: loadId });

export const nextException = (items: readonly ExceptionItemDto[], current: string | null) => items.find((item) => item.id !== current && (item.owner === null || item.owner.mine)) ?? null;
