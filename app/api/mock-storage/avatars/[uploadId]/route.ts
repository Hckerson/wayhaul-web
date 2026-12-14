import { NextResponse } from "next/server";
import { API_MOCKS, HTTP_STATUS } from "@/lib/constants";
import { withHandler } from "@/lib/utils/with-action";

type Context = RouteContext<"/api/mock-storage/avatars/[uploadId]">;

const missing = () => new NextResponse(null, { status: HTTP_STATUS.notFound });

const mocks = async (route: Context | undefined) => (API_MOCKS && route ? Promise.all([route.params, import("@/lib/mocks/profile")]) : null);

export const PUT = withHandler<Context>(async (request, _context, route) => {
    const loaded = await mocks(route);
    if (!loaded) return missing();
    const [{ uploadId }, { storeAvatar }] = loaded;
    return storeAvatar(uploadId, new Uint8Array(await request.arrayBuffer())) ? new NextResponse(null, { status: HTTP_STATUS.ok }) : missing();
});

export const GET = withHandler<Context>(async (_request, _context, route) => {
    const loaded = await mocks(route);
    const image = loaded ? loaded[1].avatarImage(loaded[0].uploadId) : null;
    return image ? new NextResponse(image.blob, { headers: { "Content-Type": image.contentType, "Cache-Control": "private, max-age=3600" } }) : missing();
});
