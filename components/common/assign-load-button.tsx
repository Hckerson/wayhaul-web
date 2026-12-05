"use client";
import { useState } from "react";
import AssignmentDialog from "@/components/common/assignment-dialog";
import Button from "@/components/ui/button";
import { ASSIGNMENT_COPY } from "@/lib/data/fleet/assignment";

interface Props {
    loadId: string;
}

export default function AssignLoadButton({ loadId }: Props) {
    const [open, setOpen] = useState(false);

    return (
        <>
            <Button tone="ink" size="sm" className="self-start sm:self-end" onPress={() => setOpen(true)}>
                {ASSIGNMENT_COPY.load.assign}
            </Button>
            {open ? <AssignmentDialog target={{ loadId }} onClose={() => setOpen(false)} /> : null}
        </>
    );
}
