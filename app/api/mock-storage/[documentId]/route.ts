import { NextResponse } from "next/server";
import { API_MOCKS, HTTP_STATUS } from "@/lib/constants";
import { withHandler } from "@/lib/utils/with-action";

type Context = RouteContext<"/api/mock-storage/[documentId]">;

const missing = () => new NextResponse(null, { status: HTTP_STATUS.notFound });

const INLINE = "inline";

const documentFiles = async (route: Context | undefined) => {
    if (!API_MOCKS || !route) return null;
    const [{ documentId }, files] = await Promise.all([route.params, import("@/lib/mocks/document-files")]);
    return { documentId, ...files };
};

export const PUT = withHandler<Context>(async (request, _context, route) => {
    const files = await documentFiles(route);
    const found = files?.storedDocument(files.documentId);
    if (!files || !found) return missing();
    found.blobs.set(files.documentId, new Uint8Array(await request.arrayBuffer()));
    return new NextResponse(null, { status: HTTP_STATUS.ok });
});

export const GET = withHandler<Context>(async (request, _context, route) => {
    const files = await documentFiles(route);
    const file = files?.documentFile(files.documentId);
    if (!file) return missing();
    const disposition = new URL(request.url).searchParams.has(INLINE) ? "inline" : "attachment";
    return new NextResponse(file.bytes, {
        headers: { "Content-Type": file.contentType, "Content-Disposition": `${disposition}; filename="${encodeURIComponent(file.fileName)}"` },
    });
});
