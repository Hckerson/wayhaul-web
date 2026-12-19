import { routes } from "@/lib/contract/routes";
import { exportJobDtoSchema } from "@/lib/contract/schemas";
import { relayRead } from "@/lib/utils/relay-read";

export const GET = relayRead((request) => {
    const dataset = exportJobDtoSchema.shape.dataset.safeParse(request.nextUrl.searchParams.get("dataset"));
    return dataset.success ? routes.exportsList({ dataset: dataset.data }) : null;
});
