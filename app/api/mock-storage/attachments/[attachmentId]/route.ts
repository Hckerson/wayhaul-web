import { NextResponse } from "next/server";
import { API_MOCKS, HTTP_STATUS } from "@/lib/constants";
import { withHandler } from "@/lib/utils/with-action";

type Context = RouteContext<"/api/mock-storage/attachments/[attachmentId]">;

const missing = () => new NextResponse(null, { status: HTTP_STATUS.notFound });

const storedAttachment = async (route: Context | undefined) => {
    if (!API_MOCKS || !route) return null;
    const [{ attachmentId }, { messagingStore }] = await Promise.all([route.params, import("@/lib/mocks/messaging-store")]);
    const store = messagingStore();
    const attachment = store.attachments.get(attachmentId);
    return attachment ? { store, attachment } : null;
};

export const PUT = withHandler<Context>(async (request, _context, route) => {
    const found = await storedAttachment(route);
    if (!found) return missing();
    found.store.blobs.set(found.attachment.id, new Uint8Array(await request.arrayBuffer()));
    return new NextResponse(null, { status: HTTP_STATUS.ok });
});

export const GET = withHandler<Context>(async (_request, _context, route) => {
    const found = await storedAttachment(route);
    const blob = found ? found.store.blobs.get(found.attachment.id) : undefined;
    if (!found || !blob) return missing();
    return new NextResponse(blob, {
        headers: { "Content-Type": found.attachment.contentType, "Content-Disposition": `attachment; filename="${encodeURIComponent(found.attachment.fileName)}"` },
    });
});
