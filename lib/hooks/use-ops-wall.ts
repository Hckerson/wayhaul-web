import { useStoredToggle } from "@/lib/hooks/use-stored-toggle";
import { OPS_DASHBOARD } from "@/lib/ops/constants";

export const useOpsWall = () => {
    const { enabled, setEnabled } = useStoredToggle(OPS_DASHBOARD.wallStorage, false);
    return { wall: enabled, setWall: setEnabled };
};
