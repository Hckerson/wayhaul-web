import type { SavedSearchAlertDto } from "@/lib/contract/schemas";
import { SAVED_COPY } from "@/lib/data/saved/copy";
import { LOAD_COPY } from "@/lib/data/loads/copy";
import { equipmentOf } from "@/lib/load-board/search";
import { SAVED } from "@/lib/saved/constants";
import type { LoadBoardQuery } from "@/lib/types";
import { dateFormatter } from "@/lib/utils/date-formatter";
import { fillTemplate } from "@/lib/utils/fill-template";

const { name: names, alerts, searches } = SAVED_COPY;

const cityOf = (place: string) => place.split(",")[0].trim();

export const searchName = ({ origin, destination, equipment }: LoadBoardQuery) => {
    const lane =
        origin && destination
            ? fillTemplate(names.lane, { origin: cityOf(origin), destination: cityOf(destination) })
            : origin
              ? cityOf(origin)
              : destination
                ? fillTemplate(names.to, { destination: cityOf(destination) })
                : names.anywhere;
    const kind = equipmentOf(equipment);
    const name = kind ? fillTemplate(names.withEquipment, { lane, equipment: LOAD_COPY.equipment[kind].toLowerCase() }) : lane;
    return name.slice(0, SAVED.nameMax);
};

export const alertLine = ({ channels, frequency, paused, pausedUntil }: SavedSearchAlertDto) => {
    if (paused) return pausedUntil ? fillTemplate(searches.pausedUntil, { date: dateFormatter(pausedUntil, SAVED.dayFormat) }) : searches.pausedOpen;
    return fillTemplate(searches.active, { frequency: alerts.frequencyShort[frequency], channels: channels.map((channel) => alerts.channelLabels[channel]).join(", ") });
};

export const dayStart = (day: string) => new Date(`${day}T00:00:00`).toISOString();
