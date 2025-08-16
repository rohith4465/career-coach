import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { ResumeSnapshot, AnalysisResult, CoachingSuggestions, CareerPlan } from "@shared/schema";

export interface UseResumeAnalyzerReturn {
  // State
  resumeId: string | null;
  snapshot: ResumeSnapshot | null;
  analysis: AnalysisResult | null;
  coaching: CoachingSuggestions | null;
  careerPlan: CareerPlan | null;
  mode: "ats" | "quality" | null;
  
  // Confirmation states
  isParsingConfirmed: boolean;
  isAnalysisConfirmed: boolean;
  isCoachingConfirmed: boolean;
  
  // Loading states
  isUploading: boolean;
  isAnalyzing: boolean;
  isCoaching: boolean;
  isPlanning: boolean;
  isExporting: boolean;
  isUpdating: boolean;
  
  // Actions
  uploadResume: (file: File) => Promise<void>;
  confirmParsing: () => void;
  analyzeResume: (jobDescription?: string, role?: string) => Promise<void>;
  getCoaching: () => Promise<void>;
  getCareerPlan: () => Promise<void>;
  exportReport: () => Promise<void>;
  updateSnapshot: (updatedSnapshot: ResumeSnapshot) => Promise<void>;
  
  // Navigation
  setActiveTab: (tab: string) => void;
}

export function useResumeAnalyzer(requestId: string, setActiveTab?: (tab: string) => void): UseResumeAnalyzerReturn {
  const [resumeId, setResumeId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<ResumeSnapshot | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [coaching, setCoaching] = useState<CoachingSuggestions | null>(null);
  const [careerPlan, setCareerPlan] = useState<CareerPlan | null>(null);
  const [mode, setMode] = useState<"ats" | "quality" | null>(null);
  
  // Confirmation states
  const [isParsingConfirmed, setIsParsingConfirmed] = useState(false);
  const [isAnalysisConfirmed, setIsAnalysisConfirmed] = useState(false);
  const [isCoachingConfirmed, setIsCoachingConfirmed] = useState(false);

  // Upload mutation
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('resume', file);
      formData.append('requestId', requestId);

      const response = await fetch('/api/parse', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      return response.json();
    },
    onSuccess: (data) => {
      setResumeId(data.resumeId);
      setSnapshot(data.snapshot);
      // Reset confirmation states on new upload
      setIsParsingConfirmed(false);
      setIsAnalysisConfirmed(false);
      setIsCoachingConfirmed(false);
    },
  });

  // Analysis mutation
  const analysisMutation = useMutation({
    mutationFn: async ({ jobDescription, role }: { jobDescription?: string; role?: string }) => {
      if (!resumeId) throw new Error('No resume uploaded');

      const response = await apiRequest('POST', '/api/analyze', {
        resumeId,
        jobDescription,
        role,
        requestId,
      });

      return response.json();
    },
    onSuccess: (data) => {
      setAnalysis(data.analysis);
      setMode(data.mode);
      setIsAnalysisConfirmed(false);
      if (setActiveTab) {
        setTimeout(() => setActiveTab('analysis'), 500);
      }
    },
  });

  // Coaching mutation
  const coachingMutation = useMutation({
    mutationFn: async () => {
      if (!resumeId) throw new Error('No resume uploaded');

      const response = await apiRequest('POST', '/api/coach', {
        resumeId,
        requestId,
      });

      return response.json();
    },
    onSuccess: (data) => {
      setCoaching(data.coaching);
      setIsCoachingConfirmed(false);
      if (setActiveTab) {
        setTimeout(() => setActiveTab('coaching'), 500);
      }
    },
  });

  // Career plan mutation
  const careerPlanMutation = useMutation({
    mutationFn: async () => {
      if (!resumeId) throw new Error('No resume uploaded');

      const response = await apiRequest('POST', '/api/career-plan', {
        resumeId,
        requestId,
      });

      return response.json();
    },
    onSuccess: (data) => {
      setCareerPlan(data.careerPlan);
      if (setActiveTab) {
        setTimeout(() => setActiveTab('career-plan'), 500);
      }
    },
  });

  // Export mutation
  const exportMutation = useMutation({
    mutationFn: async () => {
      if (!resumeId) throw new Error('No resume uploaded');

      const response = await apiRequest('POST', '/api/export', {
        resumeId,
        requestId,
      });

      // Handle blob download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `resume-analysis-${resumeId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    },
  });

  // Update snapshot mutation
  const updateMutation = useMutation({
    mutationFn: async (updatedSnapshot: ResumeSnapshot) => {
      if (!resumeId) throw new Error('No resume uploaded');

      const response = await apiRequest('POST', '/api/update-snapshot', {
        resumeId,
        snapshot: updatedSnapshot,
        requestId,
      });

      return response.json();
    },
    onSuccess: (data) => {
      setSnapshot(data.snapshot);
      // Reset analysis and coaching when snapshot is updated
      setAnalysis(null);
      setCoaching(null);
      setCareerPlan(null);
      setIsAnalysisConfirmed(false);
      setIsCoachingConfirmed(false);
    },
  });

  const confirmParsing = () => {
    setIsParsingConfirmed(true);
  };

  return {
    // State
    resumeId,
    snapshot,
    analysis,
    coaching,
    careerPlan,
    mode,
    
    // Confirmation states
    isParsingConfirmed,
    isAnalysisConfirmed,
    isCoachingConfirmed,
    
    // Loading states
    isUploading: uploadMutation.isPending,
    isAnalyzing: analysisMutation.isPending,
    isCoaching: coachingMutation.isPending,
    isPlanning: careerPlanMutation.isPending,
    isExporting: exportMutation.isPending,
    isUpdating: updateMutation.isPending,
    
    // Actions
    uploadResume: uploadMutation.mutateAsync,
    confirmParsing,
    analyzeResume: (jobDescription?: string, role?: string) => 
      analysisMutation.mutateAsync({ jobDescription, role }),
    getCoaching: coachingMutation.mutateAsync,
    getCareerPlan: careerPlanMutation.mutateAsync,
    exportReport: exportMutation.mutateAsync,
    updateSnapshot: updateMutation.mutateAsync,
    
    // Navigation
    setActiveTab: setActiveTab || (() => {}),
  };
}
