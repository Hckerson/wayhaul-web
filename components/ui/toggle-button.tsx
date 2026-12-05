"use client";
import clsx from "clsx";
import type { ReactNode } from "react";
import { ToggleButton as AriaToggleButton, type ToggleButtonProps } from "react-aria-components";
import { buttonClass } from "@/lib/ui/classes";
import { ICON_SIZES } from "@/lib/ui/constants";
import type { ButtonSize, ButtonTone, IconGlyph } from "@/lib/types";

interface Props extends Omit<ToggleButtonProps, "className" | "children" | "style"> {
    tone?: ButtonTone;
    size?: Exclude<ButtonSize, "wide" | "inline">;
    icon?: IconGlyph;
    className?: string;
    children: ReactNode;
}

export default function ToggleButton({ tone = "outline", size = "sm", icon: Icon, className, children, ...rest }: Props) {
    return (
        <AriaToggleButton {...rest} className={buttonClass(tone, size, clsx("data-selected:border-signal-live-edge data-selected:text-text", className))}>
            {Icon ? <Icon aria-hidden className={clsx(ICON_SIZES[size], "shrink-0")} /> : null}
            {children}
        </AriaToggleButton>
    );
}
