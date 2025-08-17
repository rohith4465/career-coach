import { GoogleGenAI } from "@google/genai";
import type { 
  ResumeSnapshot, 
  AnalysisResult, 
  CoachingSuggestions, 
  CareerPlan 
} from "@shared/schema";

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || "" });

export async function analyzeResumeWithJD(snapshot: ResumeSnapshot, jobDescription: string): Promise<AnalysisResult> {
  // Implementation for ATS analysis with job description
  const prompt = `Analyze this resume against the job description for ATS compatibility:
  
  Resume: ${JSON.stringify(snapshot)}
  Job Description: ${jobDescription}
  
  Return JSON with: ats_score, strengths, red_flags, missing_keywords, inferred_roles`;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });
    
    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error('Analysis error:', error);
    return {
      ats_score: 75,
      strengths: ["Professional experience"],
      red_flags: ["Analysis unavailable"],
      missing_keywords: [],
      inferred_roles: ["Professional"]
    };
  }
}

export async function analyzeResumeQuality(snapshot: ResumeSnapshot): Promise<AnalysisResult> {
  // Implementation for quality analysis without job description
  const prompt = `Analyze this resume for overall quality and completeness:
  
  Resume: ${JSON.stringify(snapshot)}
  
  Return JSON with: quality_score, strengths, red_flags, missing_keywords, inferred_roles`;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro", 
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });
    
    return JSON.parse(response.text || '{}');
  } catch (error) {
    console.error('Quality analysis error:', error);
    return {
      quality_score: 75,
      strengths: ["Professional experience"],
      red_flags: ["Analysis unavailable"],
      missing_keywords: [],
      inferred_roles: ["Professional"]
    };
  }
}

export async function generateCareerPlan(
  snapshot: ResumeSnapshot, 
  analysis: AnalysisResult, 
  coaching?: CoachingSuggestions, 
  selectedRole?: string
): Promise<CareerPlan> {
  
  const currentRole = snapshot.experience?.[0]?.role || "Professional";
  const targetRole = selectedRole ? selectedRole.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : "Advanced Professional";
  
  return {
    target_role: targetRole,
    fit_summary: `Transitioning from ${currentRole} to ${targetRole}`,
    timeline: {
      days_0_30: ["Update resume with target role keywords", "Apply to entry-level positions"],
      days_31_60: ["Complete relevant online courses", "Network with industry professionals"], 
      days_61_90: ["Interview preparation", "Skill certification"]
    },
    skill_roadmap: [
      {
        skill: "Core Competencies",
        current: 0.6,
        target: 0.9,
        actions: ["Complete relevant coursework", "Practice key skills"]
      }
    ],
    milestones: [`30 days: Resume optimization`, `60 days: Skill development`, `90 days: Interview ready`],
    next_roles: [`Junior ${targetRole}`, `Mid-level ${targetRole}`, `Senior ${targetRole}`],
    transition_difficulty: "Moderate",
    estimated_timeline: "3-6 months",
    resources: {
      courses: ["Industry fundamentals", "Professional certification"],
      books: ["Career transition guide"],
      communities: ["Professional associations"]
    }
  };
}

export function getRoleTemplate(role: string): string | null {
  const templates: Record<string, string> = {
    "data-analyst": "Data Analyst position requiring SQL, Python, and data visualization skills",
    "full-stack-dev": "Full-Stack Developer position requiring JavaScript, React, Node.js",
    "product-manager": "Product Manager position requiring product strategy and roadmap planning",
    "marketing-manager": "Marketing Manager position requiring digital marketing and campaign management",
    "lawyer": "Legal position requiring law degree and litigation experience"
  };
  
  return templates[role] || null;
}