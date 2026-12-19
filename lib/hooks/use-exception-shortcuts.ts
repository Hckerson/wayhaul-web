import { useStoredToggle } from "@/lib/hooks/use-stored-toggle";
import { EXCEPTION_SHORTCUT_STORAGE } from "@/lib/ops/constants";

export const useExceptionShortcuts = () => useStoredToggle(EXCEPTION_SHORTCUT_STORAGE, true);
