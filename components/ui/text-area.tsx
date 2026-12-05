import clsx from "clsx";
import { forwardRef, type TextareaHTMLAttributes } from "react";
import FocusCorners from "@/components/ui/focus-corners";
import { FIELD_FRAME, FIELD_INPUT, FIELD_STATES } from "@/lib/ui/constants";

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    invalid?: boolean;
}

const TextArea = forwardRef<HTMLTextAreaElement, Props>(function TextArea(props, ref) {
    const { invalid = false, className, ...rest } = props;

    return (
        <span className={clsx(FIELD_FRAME, "items-stretch px-3 py-2 text-sm", invalid ? FIELD_STATES.invalid : FIELD_STATES.idle, className)}>
            <textarea
                {...rest}
                ref={ref}
                aria-invalid={invalid || rest["aria-invalid"] || undefined}
                className={clsx(FIELD_INPUT, "caret-accent field-sizing-content max-h-48 min-h-10 resize-none leading-relaxed")}
            />
            <FocusCorners invalid={invalid} />
        </span>
    );
});

TextArea.displayName = "TextArea";

export default TextArea;
