import { fillTemplate } from "@/lib/utils/fill-template";

export interface StepMark<S extends string> {
    id: S;
    state: string;
    savedAt: string | null;
    savedBy: string | null;
}

export interface StepDraft<S extends string> {
    steps: readonly StepMark<S>[];
    viewAs: boolean;
    organisation: { id: string; name: string };
}

export type StepState = "done" | "current" | "open" | "locked";

export const markIn = <S extends string>(data: StepDraft<S>, step: S): StepMark<S> => data.steps.find(({ id }) => id === step) ?? { id: step, state: "todo", savedAt: null, savedBy: null };

export const doneIn = <S extends string>(data: StepDraft<S>, step: S) => markIn(data, step).state !== "todo";

export const reachableIn = <S extends string>(order: readonly S[], data: StepDraft<S>, step: S) => order.slice(0, order.indexOf(step)).every((earlier) => doneIn(data, earlier));

export const firstOpenIn = <S extends string>(order: readonly S[], data: StepDraft<S>) => order.find((step) => !doneIn(data, step)) ?? order[order.length - 1];

export const stateIn = <S extends string>(order: readonly S[], data: StepDraft<S>, step: S, current: S): StepState => {
    if (step === current) return "current";
    if (doneIn(data, step)) return "done";
    return reachableIn(order, data, step) ? "open" : "locked";
};

export const finishedIn = <S extends string>(order: readonly S[], data: StepDraft<S>) => order.every((step) => doneIn(data, step));

export const positionOf = <S extends string>(template: string, order: readonly S[], step: S) => fillTemplate(template, { current: String(order.indexOf(step) + 1), total: String(order.length) });
