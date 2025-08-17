import { GoogleGenAI } from "@google/genai";
import type { ResumeSnapshot, AnalysisResult, CoachingSuggestions } from "@shared/schema";

// Initialize Gemini
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "" });

export interface DynamicCareerPlan {
  // Current Standing Assessment
  current_assessment: {
    readiness_score: number;
    tier: string;
    market_position: string;
    key_strengths: string[];
    critical_gaps: string[];
    transferable_skills: string[];
  };
  
  // Strategic Career Positioning
  target_analysis: {
    role: string;
    fit_percentage: number;
    domain_distance: string;
    license_requirements: string;
    market_demand: string;
    salary_range: string;
    competition_level: string;
  };
  
  // Dynamic Career Tracks
  career_tracks: {
    name: string;
    timeline: string;
    difficulty: string;
    success_probability: number;
    milestones: Array<{
      month: number;
      title: string;
      deliverables: string[];
      success_metrics: string[];
    }>;
    resources: Array<{
      type: string;
      title: string;
      url: string;
      priority: string;
    }>;
  }[];
  
  // Skills Development Roadmap
  skills_roadmap: {
    immediate_focus: string[];
    three_month_targets: string[];
    six_month_goals: string[];
    advanced_skills: string[];
    skill_gaps_analysis: Array<{
      skill: string;
      current_level: string;
      target_level: string;
      learning_path: string[];
    }>;
  };
  
  // Real-world Application Strategy
  application_strategy: {
    job_search_timeline: string;
    target_companies: string[];
    networking_strategy: string[];
    portfolio_requirements: string[];
    interview_preparation: string[];
  };
  
  // Success Metrics & KPIs
  success_metrics: {
    monthly_goals: Array<{
      month: number;
      title: string;
      kpis: string[];
      measurement: string;
    }>;
    progress_indicators: string[];
    risk_factors: string[];
    mitigation_strategies: string[];
  };
}

export async function generateDynamicCareerPlan(
  snapshot: ResumeSnapshot,
  analysis: AnalysisResult,
  coaching?: CoachingSuggestions & { 
    standing?: any, 
    target_role?: any, 
    switch_decision?: any,
    how_to_switch?: any,
    bridge_map?: any 
  },
  selectedRole?: string
): Promise<DynamicCareerPlan> {
  
  const candidateName = snapshot.basic_info?.name || 'Candidate';
  const currentExperience = snapshot.experience?.[0];
  const education = snapshot.education?.[0];
  const targetRole = selectedRole ? selectedRole.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'Advanced Professional';

  console.log(`🔄 Generating dynamic career plan for: ${candidateName} → ${targetRole}`);
  
  // Extract insights from previous analysis and coaching
  const currentSkills = [
    ...(snapshot.skills?.technical || []),
    ...(snapshot.skills?.tools || []),
    ...(snapshot.skills?.soft || [])
  ];
  
  const strengths = analysis.strengths || [];
  const gaps = analysis.red_flags || analysis.missing_keywords || [];
  const atsScore = analysis.ats_score || analysis.overall_score || 0;
  
  // Use coaching insights if available  
  const readinessScore = coaching?.standing?.readiness_score || atsScore;
  const standingTier = coaching?.standing?.tier || (readinessScore > 70 ? 'Job-Ready' : readinessScore > 50 ? 'Getting Ready' : 'Building Foundation');
  const licenseBarrier = coaching?.target_role?.license_barrier || 'None';
  const switchVerdict = coaching?.switch_decision?.verdict || 'Go';
  const careerTracks = coaching?.how_to_switch?.tracks || [];
  const bridgeMapping = coaching?.bridge_map || [];

  const prompt = `You are a senior career strategist. Create a comprehensive, data-driven career plan using ALL accumulated analysis data.

CANDIDATE PROFILE:
Name: ${candidateName}
Current Role: ${currentExperience?.title || 'Entry Level'}
Company: ${currentExperience?.company || 'No current employment'} 
Education: ${education?.degree} from ${education?.institution}
Experience Level: ${currentExperience?.duration || '0 years'}

ACCUMULATED ANALYSIS DATA:
Current ATS Score: ${atsScore}/100
AI Readiness Score: ${readinessScore}% (${standingTier})
Current Skills: ${currentSkills.join(', ')}
Strengths Identified: ${strengths.join(', ')}
Critical Gaps: ${gaps.join(', ')}
Switch Assessment: ${switchVerdict} (License barrier: ${licenseBarrier})

TARGET ROLE: ${targetRole}

${bridgeMapping.length > 0 ? `
SKILLS TRANSLATION MAP:
${bridgeMapping.map((m: any) => `• ${m.from} → ${m.to}`).join('\n')}
` : ''}

${careerTracks.length > 0 ? `
EXISTING CAREER TRACKS IDENTIFIED:
${careerTracks.map((track: any, i: number) => `
Track ${i + 1}: ${track.name}
Steps: ${track.steps?.join(', ')}`).join('\n')}
` : ''}

Create a dynamic, evidence-based career plan in JSON format:
{
  "current_assessment": {
    "readiness_score": ${readinessScore},
    "tier": "${standingTier}",
    "market_position": "realistic assessment based on their actual profile",
    "key_strengths": ["specific strengths from analysis"],
    "critical_gaps": ["specific gaps identified from analysis"],
    "transferable_skills": ["skills that translate to target role"]
  },
  "target_analysis": {
    "role": "${targetRole}",
    "fit_percentage": 75,
    "domain_distance": "High/Medium/Low based on their background vs target",
    "license_requirements": "${licenseBarrier}",
    "market_demand": "current job market reality for this role",
    "salary_range": "realistic salary range for their experience level",
    "competition_level": "assessment of competition in this field"
  },
  "career_tracks": [
    {
      "name": "Primary Track - Direct Path",
      "timeline": "6-12 months",
      "difficulty": "Medium/High based on their gaps",
      "success_probability": 75,
      "milestones": [
        {
          "month": 1,
          "title": "Foundation Building",
          "deliverables": ["specific actions based on their gaps"],
          "success_metrics": ["measurable outcomes"]
        },
        {
          "month": 3,
          "title": "Skill Development",
          "deliverables": ["building identified missing skills"],
          "success_metrics": ["portfolio pieces, certifications"]
        },
        {
          "month": 6,
          "title": "Market Readiness", 
          "deliverables": ["job application preparation"],
          "success_metrics": ["interview callbacks, offers"]
        }
      ],
      "resources": [
        {
          "type": "Course",
          "title": "specific course for their skill gaps",
          "url": "realistic learning resource",
          "priority": "High"
        }
      ]
    }
  ],
  "skills_roadmap": {
    "immediate_focus": ["top 3 skills they need to develop first"],
    "three_month_targets": ["skills to achieve in 3 months"],
    "six_month_goals": ["advanced skills for role readiness"],
    "advanced_skills": ["skills for career progression"],
    "skill_gaps_analysis": [
      {
        "skill": "specific skill from gaps analysis",
        "current_level": "Beginner/Intermediate based on resume",
        "target_level": "Intermediate/Advanced for target role",
        "learning_path": ["specific steps to bridge this gap"]
      }
    ]
  },
  "application_strategy": {
    "job_search_timeline": "realistic timeline based on their readiness",
    "target_companies": ["companies that hire for this role in their location/background"],
    "networking_strategy": ["specific networking approaches for their field"],
    "portfolio_requirements": ["specific portfolio pieces for target role"],
    "interview_preparation": ["interview areas to focus on based on their background"]
  },
  "success_metrics": {
    "monthly_goals": [
      {
        "month": 1,
        "title": "immediate priority based on analysis",
        "kpis": ["measurable indicators"],
        "measurement": "how to track progress"
      }
    ],
    "progress_indicators": ["signs of career plan success"],
    "risk_factors": ["potential obstacles based on their profile"],
    "mitigation_strategies": ["how to overcome identified risks"]
  }
}

CRITICAL REQUIREMENTS:
1. Use their ACTUAL analysis data - don't invent new information
2. Reference their specific education, experience, and current company
3. Base timeline and difficulty on their real readiness score and gaps
4. Use their identified strengths and address their specific gaps
5. Consider their domain distance (Civil → Lawyer = High distance)
6. Factor in license requirements for target roles
7. Provide realistic market positioning based on their background
8. Reference their switch verdict (Go/Caution/Not Now) in planning`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            current_assessment: {
              type: "object",
              properties: {
                readiness_score: { type: "number" },
                tier: { type: "string" },
                market_position: { type: "string" },
                key_strengths: { type: "array", items: { type: "string" } },
                critical_gaps: { type: "array", items: { type: "string" } },
                transferable_skills: { type: "array", items: { type: "string" } }
              }
            },
            target_analysis: {
              type: "object", 
              properties: {
                role: { type: "string" },
                fit_percentage: { type: "number" },
                domain_distance: { type: "string" },
                license_requirements: { type: "string" },
                market_demand: { type: "string" },
                salary_range: { type: "string" },
                competition_level: { type: "string" }
              }
            },
            career_tracks: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  timeline: { type: "string" },
                  difficulty: { type: "string" },
                  success_probability: { type: "number" },
                  milestones: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        month: { type: "number" },
                        title: { type: "string" },
                        deliverables: { type: "array", items: { type: "string" } },
                        success_metrics: { type: "array", items: { type: "string" } }
                      }
                    }
                  },
                  resources: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: { type: "string" },
                        title: { type: "string" },
                        url: { type: "string" },
                        priority: { type: "string" }
                      }
                    }
                  }
                }
              }
            },
            skills_roadmap: {
              type: "object",
              properties: {
                immediate_focus: { type: "array", items: { type: "string" } },
                three_month_targets: { type: "array", items: { type: "string" } },
                six_month_goals: { type: "array", items: { type: "string" } },
                advanced_skills: { type: "array", items: { type: "string" } },
                skill_gaps_analysis: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      skill: { type: "string" },
                      current_level: { type: "string" },
                      target_level: { type: "string" },
                      learning_path: { type: "array", items: { type: "string" } }
                    }
                  }
                }
              }
            },
            application_strategy: {
              type: "object",
              properties: {
                job_search_timeline: { type: "string" },
                target_companies: { type: "array", items: { type: "string" } },
                networking_strategy: { type: "array", items: { type: "string" } },
                portfolio_requirements: { type: "array", items: { type: "string" } },
                interview_preparation: { type: "array", items: { type: "string" } }
              }
            },
            success_metrics: {
              type: "object",
              properties: {
                monthly_goals: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      month: { type: "number" },
                      title: { type: "string" },
                      kpis: { type: "array", items: { type: "string" } },
                      measurement: { type: "string" }
                    }
                  }
                },
                progress_indicators: { type: "array", items: { type: "string" } },
                risk_factors: { type: "array", items: { type: "string" } },
                mitigation_strategies: { type: "array", items: { type: "string" } }
              }
            }
          },
          required: ["current_assessment", "target_analysis", "career_tracks", "skills_roadmap", "application_strategy", "success_metrics"]
        }
      }
    });

    const careerPlan = JSON.parse(response.text || '{}');
    
    console.log(`✅ Dynamic career plan generated for: ${candidateName} targeting: ${targetRole}`);
    
    return careerPlan;

  } catch (error) {
    console.error('Dynamic career plan generation error:', error);
    throw new Error(`Failed to generate dynamic career plan for ${candidateName}: ${error}`);
  }
}