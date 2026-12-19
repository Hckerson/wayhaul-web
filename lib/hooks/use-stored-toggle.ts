import { useCallback, useSyncExternalStore } from "react";
import { storage } from "@/lib/utils/local-storage";

const CHANGE = "haulr:stored-toggle";
const OFF = "off";
const ON = "on";

const subscribe = (notify: () => void) => {
    window.addEventListener("storage", notify);
    window.addEventListener(CHANGE, notify);
    return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(CHANGE, notify);
    };
};

export const useStoredToggle = (key: string, fallback: boolean) => {
    const enabled = useSyncExternalStore(
        subscribe,
        () => {
            const stored = storage.getItem(key);
            return stored === ON ? true : stored === OFF ? false : fallback;
        },
        () => fallback,
    );
    const setEnabled = useCallback(
        (next: boolean) => {
            storage.setItem(key, next ? ON : OFF);
            window.dispatchEvent(new Event(CHANGE));
        },
        [key],
    );
    return { enabled, setEnabled };
};
