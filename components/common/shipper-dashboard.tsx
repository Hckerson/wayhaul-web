"use client";
import AccountStandingNotice from "@/components/common/account-standing-notice";
import AttentionQueue from "@/components/common/attention-queue";
import MetricsPanel from "@/components/common/metrics-panel";
import ShipperActiveLoads from "@/components/common/shipper-active-loads";
import ShipperApprovalAction from "@/components/common/shipper-approval-action";
import ShipperSetupGuide from "@/components/common/shipper-setup-guide";

export default function ShipperDashboard() {
    return (
        <div className="flex flex-col gap-4">
            <AccountStandingNotice />
            <ShipperSetupGuide />
            <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
                <AttentionQueue scope="shipper" renderAction={(item) => (item.action === "decideApproval" && item.actionable ? <ShipperApprovalAction item={item} /> : null)} />
                <div className="flex flex-col gap-4">
                    <ShipperActiveLoads />
                    <MetricsPanel />
                </div>
            </div>
        </div>
    );
}
