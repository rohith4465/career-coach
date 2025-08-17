import { useState } from "react";
import { cn } from "@/lib/utils";
import SnapshotTab from "./tabs/SnapshotTab";
import AnalysisTab from "./tabs/AnalysisTab";
import AICoachTab from "./tabs/AICoachTab";
import CareerPlanTab from "./tabs/CareerPlanTab";
import { LearningPlanTab } from "./tabs/LearningPlanTab";
import type { UseResumeAnalyzerReturn } from "@/hooks/use-resume-analyzer";

interface ResumeTabsProps {
  analyzer: UseResumeAnalyzerReturn;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

type TabType = "snapshot" | "analysis" | "coaching" | "career-plan" | "learning-plan";

export default function ResumeTabs({ analyzer, activeTab, setActiveTab }: ResumeTabsProps) {

  const tabs = [
    { id: "snapshot", label: "Snapshot", icon: "fas fa-camera" },
    { id: "analysis", label: "Analysis", icon: "fas fa-chart-line" },
    { id: "coaching", label: "AI Coach", icon: "fas fa-user-tie" },
    { id: "career-plan", label: "Career Plan", icon: "fas fa-map" },
    { id: "learning-plan", label: "Learning Plan", icon: "fas fa-graduation-cap" },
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
        {activeTab === "analysis" && (
          analyzer.analysis ? (
            <AnalysisTab data={{
              strengths: analyzer.analysis.strengths || [],
              gaps: analyzer.analysis.red_flags || [], // Map red_flags to gaps
              missing_keywords: analyzer.analysis.missing_keywords || []
            }} />
          ) : (
            <div className="text-center py-12 text-gray-500">
              Upload and analyze a resume to see detailed analysis
            </div>
          )
        )}
        {activeTab === "coaching" && (
          analyzer.coaching ? (
            <AICoachTab data={{
              bullet_improvements: analyzer.coaching.role_specific_tips || [],
              action_plan: analyzer.coaching.bullet_rewrites?.map(r => `Rewrite: "${r.old}" → "${r.new}"`) || [],
              keyword_pack: analyzer.analysis?.missing_keywords || []
            }} />
          ) : (
            <div className="text-center py-12 text-gray-500">
              Complete analysis first to get personalized coaching advice
            </div>
          )
        )}
        {activeTab === "career-plan" && (
          analyzer.careerPlan ? (
            <CareerPlanTab data={{
              short_term: analyzer.careerPlan.timeline?.days_0_30 || [],
              medium_term: analyzer.careerPlan.timeline?.days_31_60 || [],
              long_term: analyzer.careerPlan.timeline?.days_61_90 || []
            }} />
          ) : (
            <div className="text-center py-12 text-gray-500">
              Get coaching first to unlock your personalized career roadmap
            </div>
          )
        )}
        {activeTab === "learning-plan" && (
          analyzer.resumeId ? (
            <LearningPlanTab resumeId={analyzer.resumeId} />
          ) : (
            <div className="text-center py-12 text-gray-500">
              Upload a resume first to generate your personalized learning plan
            </div>
          )
        )}
      </div>
    </div>
  );
}
