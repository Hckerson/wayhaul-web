import type { BidActor, BidStatus } from "@/lib/types";

export const turnOf = (state: BidStatus): BidActor | null => (state === "Submitted" ? "shipper" : state === "Countered" ? "carrier" : null);
