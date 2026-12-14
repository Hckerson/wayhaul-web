import { useCallback, useSyncExternalStore } from "react";
import { EXCEPTION_SHORTCUT_STORAGE } from "@/lib/ops/constants";
import { storage } from "@/lib/utils/local-storage";

const CHANGE = "haulr:exception-shortcuts";
const OFF = "off";

const subscribe = (notify: () => void) => {
    window.addEventListener("storage", notify);
    window.addEventListener(CHANGE, notify);
    return () => {
        window.removeEventListener("storage", notify);
        window.removeEventListener(CHANGE, notify);
    };
};

export const useExceptionShortcuts = () => {
    const enabled = useSyncExternalStore(subscribe, () => storage.getItem(EXCEPTION_SHORTCUT_STORAGE) !== OFF, () => true);
    const setEnabled = useCallback((next: boolean) => {
        if (next) storage.removeItem(EXCEPTION_SHORTCUT_STORAGE);
        else storage.setItem(EXCEPTION_SHORTCUT_STORAGE, OFF);
        window.dispatchEvent(new Event(CHANGE));
    }, []);
    return { enabled, setEnabled };
};
