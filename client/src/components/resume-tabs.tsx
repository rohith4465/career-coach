import { useState } from "react";
import { cn } from "@/lib/utils";
import SnapshotTab from "./snapshot-tab";
import AnalysisTab from "./analysis-tab";
import CoachingTab from "./coaching-tab";
import CareerPlanTab from "./career-plan-tab";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";

interface ResumeTabsProps {
  analyzer: UseResumeAnalyzerReturn;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

type TabType = "snapshot" | "analysis" | "coaching" | "career-plan";

export default function ResumeTabs({ analyzer, activeTab, setActiveTab }: ResumeTabsProps) {

  const tabs = [
    { id: "snapshot", label: "Snapshot", icon: "fas fa-camera" },
    { id: "analysis", label: "Analysis", icon: "fas fa-chart-line" },
    { id: "coaching", label: "AI Coach", icon: "fas fa-user-tie" },
    { id: "career-plan", label: "Career Plan", icon: "fas fa-map" },
  ] as const;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 px-6" aria-label="Tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "border-b-2 py-4 px-1 text-sm font-medium transition-colors",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              )}
              data-testid={`tab-${tab.id}`}
            >
              <i className={`${tab.icon} mr-2`}></i>
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="p-6">
        {activeTab === "snapshot" && <SnapshotTab analyzer={analyzer} />}
        {activeTab === "analysis" && <AnalysisTab analyzer={analyzer} />}
        {activeTab === "coaching" && <CoachingTab analyzer={analyzer} />}
        {activeTab === "career-plan" && <CareerPlanTab analyzer={analyzer} />}
      </div>
    </div>
  );
}
