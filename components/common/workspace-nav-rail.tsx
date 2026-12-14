"use client";
import clsx from "clsx";
import { SidePanelClose, SidePanelOpen } from "@carbon/icons-react";
import WorkspaceNav from "@/components/common/workspace-nav";
import IconButton from "@/components/ui/icon-button";
import { NAV_COPY } from "@/lib/data/navigation";
import { useNavCollapsed } from "@/lib/hooks/use-nav-collapsed";

export default function WorkspaceNavRail() {
    const { collapsed, toggle } = useNavCollapsed();

    return (
        <aside
            className={clsx(
                "border-border sticky top-(--workspace-header) hidden h-[calc(100svh-var(--workspace-header))] shrink-0 flex-col justify-between overflow-y-auto border-r py-4 xl:flex",
                collapsed ? "w-14" : "w-56",
            )}
        >
            <WorkspaceNav compact={collapsed} />
            <div className={clsx("flex px-2 pt-4", collapsed ? "justify-center" : "justify-end")}>
                <IconButton label={collapsed ? NAV_COPY.expand : NAV_COPY.collapse} icon={collapsed ? SidePanelOpen : SidePanelClose} size="sm" onPress={toggle} />
            </div>
        </aside>
    );
}
