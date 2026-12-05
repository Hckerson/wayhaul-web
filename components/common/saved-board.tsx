"use client";
import SavedSearches from "@/components/common/saved-searches";
import WatchedLoads from "@/components/common/watched-loads";

export default function SavedBoard() {
    return (
        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start">
            <WatchedLoads />
            <SavedSearches />
        </div>
    );
}
