import type { MetricDto, OnboardingTaskDto } from "@/lib/contract/schemas";
import type { ActiveGroupId, AgentMetricPeriod, ChoiceOption, MetricPeriod } from "@/lib/types";

export const SHIPPER_DASHBOARD_COPY = {
    meta: "Dashboard",
    title: "Dashboard",
    actions: { post: "Post a load", quote: "Get a quote" },
    guide: {
        label: "Get set up",
        progress: "{done} of {total} done",
        hide: "Hide setup guide",
        hidden: "Setup guide hidden",
        done: "Done",
        tasks: {
            quote: { label: "Price your first lane", detail: "Get an instant rate, then post it as a load." },
            invite: { label: "Invite a colleague", detail: "From your organisation settings, coming soon." },
            facility: { label: "Add a facility", detail: "Docks, hours and contacts, coming soon." },
        } satisfies Record<OnboardingTaskDto["id"], { label: string; detail: string }>,
    },
    loads: {
        label: "Active loads",
        groups: { posted: "Posted", booked: "Booked", inTransit: "In transit", awaitingPod: "Awaiting POD" } satisfies Record<ActiveGroupId, string>,
        stages: { waiting: "waiting", moving: "moving", done: "delivered" },
        late: "{count} late",
        open: "{count} {group}. Open {stage} shipments",
        openLate: "{count} late. Open late shipments",
        checked: "Counted {age}",
        empty: "No active loads yet.",
    },
    approval: {
        approve: "Approve",
        sendBack: "Send back",
        review: "Review",
        sendBackTitle: "Send {load} back",
        sendBackBody: "The requester is told why. A load goes back to draft; a bid opens again.",
        keep: "Keep it waiting",
        decided: "Someone else already decided this request. The list is refreshed.",
    },
} as const;

export const METRICS_COPY = {
    label: "Service and spend",
    period: "Period",
    periods: [
        { value: "week", label: "This week" },
        { value: "30d", label: "Last 30 days" },
        { value: "quarter", label: "Quarter" },
    ] satisfies ChoiceOption<MetricPeriod>[],
    announce: "Showing {period}.",
    names: {
        onTimePickup: "On-time pickup",
        onTimeDelivery: "On-time delivery",
        trackingCompliance: "Tracking compliance",
        spend: "Spend",
        costPerMile: "Cost per mile",
        timeToCoverage: "Time to coverage",
        claimed: "Claimed",
        resolved: "Resolved",
        medianResolve: "Median time to resolve",
    } satisfies Record<MetricDto["id"], string>,
    definitions: {
        onTimePickup: "Share of delivered loads whose carrier arrived at pickup before the appointment window closed.",
        onTimeDelivery: "Share of delivered loads that arrived at the final stop before the delivery window closed.",
        trackingCompliance: "Share of delivered loads that reported a position at least every 90 minutes while moving.",
        spend: "Total of agreed shipper charges on loads delivered in the period.",
        costPerMile: "Spend divided by the loaded miles of those loads.",
        timeToCoverage: "Average time from posting to a carrier booking.",
        claimed: "Exceptions you claimed in the period.",
        resolved: "Exceptions you resolved in the period.",
        medianResolve: "Middle value of the time from your claim to your resolution, for exceptions you resolved in the period.",
    } satisfies Record<MetricDto["id"], string>,
    change: { up: "up {delta} on the previous period", down: "down {delta} on the previous period", flat: "same as the previous period", none: "nothing to compare with yet" },
    sample: { one: "Based on 1 delivered load", other: "Based on {count} delivered loads" },
    empty: "No delivered loads in this period. Try a longer period.",
    withheld: "Not shown for your role.",
    noValue: "Not enough data",
    points: { one: "1 point", other: "{count} points" },
    hours: "{hours} h",
    minutes: "{minutes} min",
    perMile: "{amount}/mi",
    checked: "Updated {age}",
} as const;

export const AGENT_METRICS_COPY = {
    label: "My throughput",
    periods: [
        { value: "shift", label: "This shift" },
        { value: "7d", label: "Last 7 days" },
    ] satisfies ChoiceOption<AgentMetricPeriod>[],
    sample: { one: "Based on 1 claimed exception", other: "Based on {count} claimed exceptions" },
    empty: "Nothing claimed yet this shift.",
} as const;
