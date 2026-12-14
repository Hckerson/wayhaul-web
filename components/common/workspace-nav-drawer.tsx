"use client";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "@carbon/icons-react";
import WorkspaceNav from "@/components/common/workspace-nav";
import Drawer from "@/components/ui/drawer";
import IconButton from "@/components/ui/icon-button";
import { NAV_COPY } from "@/lib/data/navigation";

export default function WorkspaceNavDrawer() {
    const pathname = usePathname();
    const [open, setOpen] = useState<string | null>(null);
    const isOpen = open === pathname;

    return (
        <div className="xl:hidden">
            <IconButton label={NAV_COPY.menu} icon={Menu} size="sm" onPress={() => setOpen(pathname)} />
            <Drawer isOpen={isOpen} onOpenChange={(next) => setOpen(next ? pathname : null)} title={NAV_COPY.menu} side="left" width="sm">
                <WorkspaceNav onNavigate={() => setOpen(null)} />
            </Drawer>
        </div>
    );
}
