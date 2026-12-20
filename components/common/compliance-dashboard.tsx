import ComplianceAffectedLoads from "@/components/common/compliance-affected-loads";
import ComplianceMonitoring from "@/components/common/compliance-monitoring";
import ComplianceQueue from "@/components/common/compliance-queue";

export default function ComplianceDashboard() {
    return (
        <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <ComplianceQueue />
            <div className="flex min-w-0 flex-col gap-4">
                <ComplianceMonitoring />
                <ComplianceAffectedLoads />
            </div>
        </div>
    );
}
