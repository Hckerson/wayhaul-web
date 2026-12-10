import { format } from "date-fns";
import { DATE_VALUE_FORMAT, TIME_MS } from "@/lib/constants";
import { twoDigits } from "@/lib/utils/number";

export const todayValue = () => format(new Date(), DATE_VALUE_FORMAT);

export const dateFormatter = (date: string, formatString: string) => {
    if (!date) return "";
    const dateObj = new Date(date);
    return isNaN(dateObj.getTime()) ? date : format(dateObj, formatString);
};

const SHORT_DAY = "EEE, MMM d";

export const shortDay = (date: string) => dateFormatter(date, SHORT_DAY);

export const dayStart = (day: string) => new Date(`${day}T00:00:00`).toISOString();

export const dayAfter = (day: string) => new Date(Date.parse(dayStart(day)) + TIME_MS.day).toISOString();

const SECONDS_PER_MINUTE = 60;

export const formatClock = (seconds: number) => `${twoDigits(Math.floor(seconds / SECONDS_PER_MINUTE))}:${twoDigits(seconds % SECONDS_PER_MINUTE)}`;
