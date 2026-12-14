import { useState } from "react";
import { REAUTH_REQUIRED } from "@/lib/profile/constants";
import { failureFrom } from "@/lib/utils/action-result";

interface Gate {
    action: string;
    retry: () => void;
}

export const useReauthGate = () => {
    const [gate, setGate] = useState<Gate | null>(null);
    return {
        needsReauth: (error: unknown, action: string, retry: () => void) => {
            if (failureFrom(error)?.message !== REAUTH_REQUIRED) return false;
            setGate({ action, retry });
            return true;
        },
        dialog: {
            isOpen: gate !== null,
            action: gate?.action ?? "",
            onClose: () => setGate(null),
            onVerified: () => {
                gate?.retry();
                setGate(null);
            },
        },
    };
};
