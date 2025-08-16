import * as fs from "fs";
import { GoogleGenAI, Modality } from "@google/genai";
import OpenAI from "openai";
import { type ResumeSnapshot, type AnalysisResult, type CoachingSuggestions, type CareerPlan, ROLE_TEMPLATES } from "@shared/schema";

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// OpenAI client for coaching (faster and more reliable than Gemini)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY || "" });

export async function analyzeResumeWithJD(snapshot: ResumeSnapshot, jobDescription: string): Promise<AnalysisResult> {
  const prompt = `Analyze this resume against the job description and provide a comprehensive ATS analysis.

Resume:
${JSON.stringify(snapshot, null, 2)}

Job Description:
${jobDescription}

Analyze and respond with JSON in this exact format:
{
  "ats_score": number (0-100),
  "strengths": ["matched keyword 1", "matched keyword 2"],
  "missing_keywords": ["missing keyword 1", "missing keyword 2"],
  "red_flags": ["red flag 1", "red flag 2"],
  "skill_match": [{"skill": "React", "resume": 0.8, "jd": 0.9}],
  "weak_verbs": ["worked on", "helped with"],
  "metric_opportunities": ["Led team - specify team size", "Improved performance - add percentage"]
}

Focus on:
- ATS keyword matching
- Quantifiable achievements vs requirements
- Technical skill alignment
- Experience level match
- Format and structure issues`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash", // Note that the newest Gemini model series is "gemini-2.5-flash" or gemini-2.5-pro"
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            ats_score: { type: "number" },
            strengths: { type: "array", items: { type: "string" } },
            missing_keywords: { type: "array", items: { type: "string" } },
            red_flags: { type: "array", items: { type: "string" } },
            skill_match: { 
              type: "array", 
              items: { 
                type: "object",
                properties: {
                  skill: { type: "string" },
                  resume: { type: "number" },
                  jd: { type: "number" }
                }
              }
            },
            weak_verbs: { type: "array", items: { type: "string" } },
            metric_opportunities: { type: "array", items: { type: "string" } }
          }
        }
      },
      contents: prompt,
    });

    const result = JSON.parse(response.text || "{}");
    
    return {
      ats_score: Math.max(0, Math.min(100, result.ats_score || 0)),
      strengths: result.strengths || [],
      missing_keywords: result.missing_keywords || [],
      red_flags: result.red_flags || [],
      skill_match: result.skill_match || [],
      weak_verbs: result.weak_verbs || [],
      metric_opportunities: result.metric_opportunities || []
    };
  } catch (error) {
    throw new Error(`Analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function analyzeResumeQuality(snapshot: ResumeSnapshot, inferredRole?: string): Promise<AnalysisResult> {
  const prompt = `Analyze this resume for overall quality without a specific job description.

Resume:
${JSON.stringify(snapshot, null, 2)}

${inferredRole ? `Inferred target role: ${inferredRole}` : ''}

Provide a comprehensive quality analysis in JSON format:
{
  "quality_score": number (0-100),
  "strengths": ["strength 1", "strength 2"],
  "red_flags": ["red flag 1", "red flag 2"],
  "weak_verbs": ["worked on", "helped with"],
  "metric_opportunities": ["bullet without metrics"],
  "inferred_roles": ["likely role 1", "likely role 2"]
}

Focus on:
- Resume structure and formatting
- Action verb strength
- Quantifiable achievements
- Skill presentation
- Experience progression
- Missing contact information
- Employment gaps
- Weak language usage`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro", // Note that the newest Gemini model series is "gemini-2.5-flash" or gemini-2.5-pro"
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            quality_score: { type: "number" },
            strengths: { type: "array", items: { type: "string" } },
            red_flags: { type: "array", items: { type: "string" } },
            weak_verbs: { type: "array", items: { type: "string" } },
            metric_opportunities: { type: "array", items: { type: "string" } },
            inferred_roles: { type: "array", items: { type: "string" } }
          }
        }
      },
      contents: prompt,
    });

    const result = JSON.parse(response.text || "{}");
    
    return {
      quality_score: Math.max(0, Math.min(100, result.quality_score || 0)),
      strengths: result.strengths || [],
      missing_keywords: [],
      red_flags: result.red_flags || [],
      skill_match: [],
      weak_verbs: result.weak_verbs || [],
      metric_opportunities: result.metric_opportunities || [],
      inferred_roles: result.inferred_roles || []
    };
  } catch (error) {
    throw new Error(`Quality analysis failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function generateCoachingSuggestions(snapshot: ResumeSnapshot, analysis: AnalysisResult, jobDescription?: string): Promise<CoachingSuggestions> {
  const prompt = `Based on this resume and analysis, provide AI coaching suggestions.

Resume:
${JSON.stringify(snapshot, null, 2)}

Analysis:
${JSON.stringify(analysis, null, 2)}

${jobDescription ? `Job Description: ${jobDescription}` : ''}

Provide coaching suggestions in JSON format:
{
  "summary": "Brief career fit and improvement summary",
  "bullet_rewrites": [{"old": "original bullet", "new": "improved bullet with action+result"}],
  "role_specific_tips": ["tip 1", "tip 2", "tip 3"],
  "headline_suggestions": ["headline 1", "headline 2", "headline 3"]
}

Focus on:
- Rewriting 3-5 weakest bullets with strong action verbs and quantified results
- Role-specific improvements based on target position
- Compelling resume headlines that capture value proposition
- Career positioning and fit assessment`;

  try {
    // Using OpenAI GPT-4o for faster and more reliable coaching (the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user)
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a career coaching expert. Provide structured, actionable feedback for resume improvement. Always respond with valid JSON in the exact format requested."
        },
        {
          role: "user",
          content: prompt
        }
      ],
      response_format: { type: "json_object" },
      temperature: 0.3,
      max_tokens: 2000
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    
    return {
      summary: result.summary || "Career coaching analysis completed.",
      bullet_rewrites: result.bullet_rewrites || [],
      role_specific_tips: result.role_specific_tips || [],
      headline_suggestions: result.headline_suggestions || []
    };
  } catch (error) {
    throw new Error(`Coaching suggestions failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export async function generateCareerPlan(snapshot: ResumeSnapshot, analysis: AnalysisResult, coaching: CoachingSuggestions, targetRole?: string): Promise<CareerPlan> {
  const prompt = `Create a personalized 90-day career roadmap based on this profile.

Resume:
${JSON.stringify(snapshot, null, 2)}

Analysis:
${JSON.stringify(analysis, null, 2)}

Coaching:
${JSON.stringify(coaching, null, 2)}

${targetRole ? `Target Role: ${targetRole}` : ''}

Generate a comprehensive 90-day career plan in JSON format:
{
  "target_role": "specific target role title",
  "fit_summary": "assessment of candidate fit for target role",
  "timeline": {
    "days_0_30": ["action 1", "action 2", "action 3"],
    "days_31_60": ["action 1", "action 2", "action 3"],
    "days_61_90": ["action 1", "action 2", "action 3"]
  },
  "skill_roadmap": [
    {"skill": "Leadership", "current": 0.4, "target": 0.8, "actions": ["action 1", "action 2"]}
  ],
  "projects": [
    {"title": "project name", "why": "rationale", "deliverable": "expected outcome"}
  ],
  "portfolio": ["portfolio item 1", "portfolio item 2"],
  "networking": {
    "targets": ["target 1", "target 2"],
    "scripts": ["script 1", "script 2"],
    "cadence": "weekly schedule"
  },
  "weekly_routine": ["task 1", "task 2"],
  "kpi_targets": [
    {"metric": "Applications Sent", "target": 10, "unit": "count"},
    {"metric": "Interviews Secured", "target": 3, "unit": "count"}
  ],
  "resources": {
    "courses": ["course 1", "course 2"],
    "books": ["book 1", "book 2"],
    "tools": ["tool 1", "tool 2"]
  }
}

Create actionable, specific, and measurable goals for career advancement.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro", // Note that the newest Gemini model series is "gemini-2.5-flash" or gemini-2.5-pro"
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            target_role: { type: "string" },
            fit_summary: { type: "string" },
            timeline: {
              type: "object",
              properties: {
                days_0_30: { type: "array", items: { type: "string" } },
                days_31_60: { type: "array", items: { type: "string" } },
                days_61_90: { type: "array", items: { type: "string" } }
              }
            },
            skill_roadmap: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  skill: { type: "string" },
                  current: { type: "number" },
                  target: { type: "number" },
                  actions: { type: "array", items: { type: "string" } }
                }
              }
            },
            projects: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  why: { type: "string" },
                  deliverable: { type: "string" }
                }
              }
            },
            portfolio: { type: "array", items: { type: "string" } },
            networking: {
              type: "object",
              properties: {
                targets: { type: "array", items: { type: "string" } },
                scripts: { type: "array", items: { type: "string" } },
                cadence: { type: "string" }
              }
            },
            weekly_routine: { type: "array", items: { type: "string" } },
            kpi_targets: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  metric: { type: "string" },
                  target: { type: "number" },
                  unit: { type: "string" }
                }
              }
            },
            resources: {
              type: "object",
              additionalProperties: {
                type: "array",
                items: { type: "string" }
              }
            }
          }
        }
      },
      contents: prompt,
    });

    const result = JSON.parse(response.text || "{}");
    
    return {
      target_role: result.target_role || "Career advancement",
      fit_summary: result.fit_summary || "Career plan generated successfully.",
      timeline: result.timeline || { days_0_30: [], days_31_60: [], days_61_90: [] },
      skill_roadmap: result.skill_roadmap || [],
      projects: result.projects || [],
      portfolio: result.portfolio || [],
      networking: result.networking || { targets: [], scripts: [], cadence: "weekly" },
      weekly_routine: result.weekly_routine || [],
      kpi_targets: result.kpi_targets || [],
      resources: result.resources || {}
    };
  } catch (error) {
    throw new Error(`Career plan generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

export function getRoleTemplate(roleKey: string): string | undefined {
  return ROLE_TEMPLATES[roleKey];
}