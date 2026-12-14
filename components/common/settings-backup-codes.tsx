"use client";
import Button from "@/components/ui/button";
import CopyButton from "@/components/ui/copy-button";
import Dialog from "@/components/ui/dialog";
import { SETTINGS_COPY } from "@/lib/data/settings/copy";

interface Props {
    codes: readonly string[] | null;
    onClose: () => void;
}

const copy = SETTINGS_COPY.codes;

export default function SettingsBackupCodes({ codes, onClose }: Props) {
    return (
        <Dialog
            isOpen={codes !== null}
            onOpenChange={(open) => (open ? undefined : onClose())}
            title={copy.title}
            description={copy.body}
            dismissable={false}
            role="alertdialog"
            width="sm"
            footer={
                <Button tone="ink" onPress={onClose}>
                    {copy.done}
                </Button>
            }
        >
            {codes ? (
                <div className="flex flex-col gap-3">
                    <ol className="border-border grid grid-cols-2 gap-2 border p-3 font-mono text-sm">
                        {codes.map((code) => (
                            <li key={code} className="text-text tracking-wider">
                                {code}
                            </li>
                        ))}
                    </ol>
                    <CopyButton value={codes.join("\n")} label={copy.copy} done={copy.copied} />
                </div>
            ) : null}
        </Dialog>
    );
}
