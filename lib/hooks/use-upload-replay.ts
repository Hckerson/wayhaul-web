import { nanoid } from "nanoid";
import { useEffect, useEffectEvent, useRef, useSyncExternalStore } from "react";
import { uploadQueue } from "@/lib/carrier-onboarding/upload-queue";
import { ONBOARDING_COPY } from "@/lib/data/onboarding/copy";
import { useCompanyUpload, type CompanyUpload } from "@/lib/hooks/use-org-documents";
import { errorMessage, failureFrom } from "@/lib/utils/action-result";

export function useUploadReplay(owner: string | null, organisation: string) {
    const entries = useSyncExternalStore(uploadQueue.subscribe, uploadQueue.snapshot, uploadQueue.serverSnapshot);
    const upload = useCompanyUpload();
    const running = useRef(false);

    const replay = useEffectEvent(async () => {
        if (!owner || running.current || !navigator.onLine) return;
        running.current = true;
        try {
            await uploadQueue.load(owner);
            for (const entry of uploadQueue.snapshot().filter((queued) => !queued.failure)) {
                const file = await uploadQueue.file(entry);
                if (!file) {
                    await uploadQueue.remove(entry.id);
                    continue;
                }
                try {
                    await upload.mutateAsync({ file, request: entry.request });
                    await uploadQueue.remove(entry.id);
                } catch (cause) {
                    const failure = failureFrom(cause);
                    if (!navigator.onLine || failure?.errorClass === "offline") break;
                    await uploadQueue.fail(entry, failure ? errorMessage(failure) : ONBOARDING_COPY.errors.save);
                }
            }
        } finally {
            running.current = false;
        }
    });

    useEffect(() => {
        const run = () => void replay();
        run();
        window.addEventListener("online", run);
        return () => window.removeEventListener("online", run);
    }, [owner]);

    const queue = (pending: CompanyUpload) => {
        if (!owner) return Promise.resolve();
        const { file, request } = pending;
        return uploadQueue.add({ id: nanoid(), owner, organisation, fileName: file.name, contentType: file.type, request, createdAt: new Date().getTime(), failure: null }, file);
    };

    const discard = (id: string) => uploadQueue.remove(id);

    return { entries: entries.filter((entry) => entry.owner === owner), queue, discard, progress: upload.progress, replaying: upload.isPending };
}
