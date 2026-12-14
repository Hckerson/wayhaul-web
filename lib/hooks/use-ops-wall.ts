import { useCallback, useSyncExternalStore } from "react";
import { OPS_DASHBOARD } from "@/lib/ops/constants";
import { storage } from "@/lib/utils/local-storage";

const CHANGE = "haulr:ops-wall-change";
const ON = "on";

const subscribe = (notify: () => void) => {
    window.addEventListener("storage", notify);
    window.addEventListener(CHANGE, notify);
    return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(CHANGE, notify);
    };
};

export const useOpsWall = () => {
    const wall = useSyncExternalStore(subscribe, () => storage.getItem(OPS_DASHBOARD.wallStorage) === ON, () => false);
    const setWall = useCallback((next: boolean) => {
        if (next) storage.setItem(OPS_DASHBOARD.wallStorage, ON);
        else storage.removeItem(OPS_DASHBOARD.wallStorage);
        window.dispatchEvent(new Event(CHANGE));
    }, []);
    return { wall, setWall };
};
