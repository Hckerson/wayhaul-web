import { useSyncExternalStore } from "react";
import { NAV_COLLAPSED_KEY } from "@/lib/navigation/primary";
import { storage } from "@/lib/utils/local-storage";

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", listener);
    };
};

const snapshot = () => storage.getItem(NAV_COLLAPSED_KEY) === "1";

export const useNavCollapsed = () => {
    const collapsed = useSyncExternalStore(subscribe, snapshot, () => false);
    const toggle = () => {
        storage.setItem(NAV_COLLAPSED_KEY, collapsed ? "0" : "1");
        listeners.forEach((listener) => listener());
    };
    return { collapsed, toggle };
};
