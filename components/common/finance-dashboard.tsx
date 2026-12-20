import AttentionQueue from "@/components/common/attention-queue";
import FinanceDisputes from "@/components/common/finance-disputes";
import MetricsPanel from "@/components/common/metrics-panel";
import PayoutFailures from "@/components/common/payout-failures";
import PodReviewQueue from "@/components/common/pod-review-queue";

export default function FinanceDashboard() {
    return (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
            <div className="flex min-w-0 flex-col gap-4">
                <PodReviewQueue />
                <PayoutFailures />
                <FinanceDisputes />
            </div>
            <div className="flex min-w-0 flex-col gap-4">
                <AttentionQueue scope="finance" />
                <MetricsPanel scope="receivables" />
                <MetricsPanel scope="quickPay" />
            </div>
        </div>
    );
}
