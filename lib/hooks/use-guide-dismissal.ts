import { useCallback, useSyncExternalStore } from "react";
import { DASHBOARD } from "@/lib/dashboard/constants";
import { storage } from "@/lib/utils/local-storage";

const CHANGE = "haulr:setup-guide";

const subscribe = (notify: () => void) => {
    window.addEventListener("storage", notify);
    window.addEventListener(CHANGE, notify);
    return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(CHANGE, notify);
    };
};

export const useGuideDismissal = (userId: string) => {
    const key = `${DASHBOARD.guideKey}${userId}`;
    const hidden = useSyncExternalStore(subscribe, () => storage.getItem(key) === "1", () => true);
    const hide = useCallback(() => {
        storage.setItem(key, "1");
        window.dispatchEvent(new Event(CHANGE));
    }, [key]);
    return { hidden, hide };
};
