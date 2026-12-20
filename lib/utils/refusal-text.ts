import { HTTP_STATUS } from "@/lib/constants";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";

const SPOKEN: readonly number[] = [HTTP_STATUS.forbidden, HTTP_STATUS.notFound, HTTP_STATUS.conflict, HTTP_STATUS.unprocessable];

export const refusalText = (error: unknown) => {
    const failure = failureFrom(error);
    if (!failure) return null;
    return SPOKEN.includes(failure.status) ? failure.message : errorMessage(failure);
};
