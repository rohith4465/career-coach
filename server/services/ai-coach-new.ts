import { GoogleGenAI } from "@google/genai";
import { ResumeSnapshot, AnalysisResult, CoachingSuggestions } from "@shared/schema";

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || "" });

export async function generatePersonalizedCoaching(
  snapshot: ResumeSnapshot, 
  analysis: AnalysisResult, 
  jobDescription?: string, 
  selectedRole?: string
): Promise<CoachingSuggestions> {
  
  // Extract resume data with proper typing
  const currentExperience = snapshot.experience?.[0];
  const educationBackground = snapshot.education?.[0];
  const allSkills = [...(snapshot.skills?.technical || []), ...(snapshot.skills?.soft || [])];
  const candidateName = snapshot.name || snapshot.basic_info?.name || 'Candidate';
  
  const prompt = `You are an expert career coach. Provide truly personalized coaching for this SPECIFIC person.

CANDIDATE PROFILE:
Name: ${candidateName}
Email: ${snapshot.email || snapshot.basic_info?.email || 'Not provided'}
Phone: ${snapshot.phone || snapshot.basic_info?.phone || 'Not provided'}
Location: ${snapshot.location || snapshot.basic_info?.location || 'Not provided'}

EDUCATION:
${snapshot.education?.map(edu => 
  `• ${edu.degree} from ${edu.institution} (${edu.graduation_date || 'In progress'})`
).join('\n') || 'No education listed'}

EXPERIENCE:
${snapshot.experience?.map((exp, index) => 
  `${index + 1}. ${exp.title} at ${exp.company} (${exp.duration})
     Achievements: ${exp.description?.join('. ') || 'No details provided'}`
).join('\n') || 'No professional experience listed'}

SKILLS:
Technical: ${snapshot.skills?.technical?.join(', ') || 'None listed'}
Soft Skills: ${snapshot.skills?.soft?.join(', ') || 'None listed'}
Languages: ${snapshot.skills?.languages?.join(', ') || 'None listed'}

PROJECTS:
${snapshot.projects?.map(proj => 
  `• ${proj.title}: ${proj.description}
    Technologies: ${proj.technologies?.join(', ')}`
).join('\n') || 'No projects listed'}

ANALYSIS RESULTS:
Quality Score: ${analysis.overall_score || analysis.ats_score || 'N/A'}/100
Strengths: ${analysis.strengths?.join(', ') || 'Analysis pending'}
Areas for improvement: ${analysis.red_flags?.join(', ') || 'Analysis pending'}
Missing keywords: ${analysis.missing_keywords?.join(', ') || 'None identified'}

TARGET ROLE: ${selectedRole?.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'General career advancement'}

Generate comprehensive career coaching with pivot analysis in JSON format:
{
  "standing": {
    "readiness_score": 56,
    "tier": "Getting Ready",
    "strengths": ["Documentation discipline", "Cross-functional coordination"],
    "gaps": ["No proven legal writing samples", "No license"],
    "health": {"numbers_pct": 18, "action_verbs_pct": 52, "len_pages": 1.4, "typos": 0}
  },
  "target_role": {
    "role": "${selectedRole?.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'General career advancement'}",
    "core_duties": ["primary responsibilities for this role"],
    "must_haves": ["essential skills/qualifications needed"],
    "license_barrier": "Required/Recommended/None",
    "entry_pathways": ["degree/cert/internship options"]
  },
  "switch_decision": {
    "verdict": "Go/Caution/Not now",
    "reasons": ["why this assessment was made"],
    "domain_distance": "High/Medium/Low",
    "transferable_overlap": 65
  },
  "how_to_switch": {
    "tracks": [
      {
        "name": "Track A - Adjacent Fast-Pivot (3-6 months)",
        "steps": ["specific actionable steps with measurable criteria"]
      },
      {
        "name": "Track B - Pivot with Credential (6-18 months)", 
        "steps": ["degree/certification pathway steps"]
      }
    ]
  },
  "bridge_map": [
    {"from": "current skill/experience", "to": "target role equivalent"}
  ],
  "summary": "Brief career assessment for this specific person",
  "immediate_improvements": ["3-4 specific actions based on their actual resume"],
  "role_specific_tips": ["3-4 tips for their target role based on their background"],
  "bullet_rewrites": [
    {"old": "actual bullet from their resume", "new": "improved version", "reason": "why this is better"}
  ],
  "skill_gaps": ["specific skills they need based on their target role"],
  "next_steps": ["5 concrete next steps for this person"],
  "networking_advice": "specific networking advice based on their field and location"
}

CAREER PIVOT ANALYSIS INSTRUCTIONS:
1. Assess current readiness score (0-100) based on: skills coverage (45%), tools coverage (20%), relevance (20%), quantified achievements (15%)
2. Determine license barrier: "Required" for Lawyer/Doctor, "Recommended" for Clinical Research/Legal Ops, "None" for most others  
3. Calculate verdict: "Go" if ready + no major barriers, "Caution" if license needed or readiness < 50, "Not now" if major mismatch
4. Identify transferable skills mapping from their current domain to target role
5. Provide realistic timeline tracks: adjacent pivot (3-6mo), credential-based (6-18mo), long-term degree (2-5yr)

For Civil/Construction → Lawyer: Focus on documentation, compliance, contract management skills
For Civil/Construction → Clinical Research: Focus on lab testing, SOPs, data quality, research methodology  
For Civil/Construction → Doctor: Emphasize long-term MBBS pathway while suggesting adjacent healthcare roles

Reference their actual experience at ${currentExperience?.company || 'their current company'} and their ${educationBackground?.degree || 'educational background'}. Use their real data only.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            standing: {
              type: "object",
              properties: {
                readiness_score: { type: "number" },
                tier: { type: "string" },
                strengths: { type: "array", items: { type: "string" } },
                gaps: { type: "array", items: { type: "string" } },
                health: {
                  type: "object", 
                  properties: {
                    numbers_pct: { type: "number" },
                    action_verbs_pct: { type: "number" },
                    len_pages: { type: "number" },
                    typos: { type: "number" }
                  }
                }
              }
            },
            target_role: {
              type: "object",
              properties: {
                role: { type: "string" },
                core_duties: { type: "array", items: { type: "string" } },
                must_haves: { type: "array", items: { type: "string" } },
                license_barrier: { type: "string" },
                entry_pathways: { type: "array", items: { type: "string" } }
              }
            },
            switch_decision: {
              type: "object",
              properties: {
                verdict: { type: "string" },
                reasons: { type: "array", items: { type: "string" } },
                domain_distance: { type: "string" },
                transferable_overlap: { type: "number" }
              }
            },
            how_to_switch: {
              type: "object",
              properties: {
                tracks: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: {
                      name: { type: "string" },
                      steps: { type: "array", items: { type: "string" } }
                    }
                  }
                }
              }
            },
            bridge_map: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  from: { type: "string" },
                  to: { type: "string" }
                }
              }
            },
            summary: { type: "string" },
            immediate_improvements: { type: "array", items: { type: "string" } },
            role_specific_tips: { type: "array", items: { type: "string" } },
            bullet_rewrites: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  old: { type: "string" },
                  new: { type: "string" },
                  reason: { type: "string" }
                }
              }
            },
            skill_gaps: { type: "array", items: { type: "string" } },
            next_steps: { type: "array", items: { type: "string" } },
            networking_advice: { type: "string" }
          },
          required: ["standing", "target_role", "switch_decision", "summary", "immediate_improvements", "next_steps"]
        }
      }
    });

    const coaching = JSON.parse(response.text || '{}');
    
    console.log(`✅ Dynamic coaching generated for: ${candidateName} targeting: ${selectedRole || 'general career advancement'}`);
    
    return {
      // New comprehensive coaching data
      standing: coaching.standing || {},
      target_role: coaching.target_role || {},
      switch_decision: coaching.switch_decision || {},
      how_to_switch: coaching.how_to_switch || {},
      bridge_map: coaching.bridge_map || [],
      
      // Original coaching data (backward compatibility)
      overall_feedback: coaching.summary || "Personalized coaching generated successfully",
      bullet_improvements: coaching.bullet_rewrites || [],
      skill_recommendations: coaching.skill_gaps || [],
      experience_recommendations: coaching.role_specific_tips || [],
      format_suggestions: coaching.immediate_improvements || [],
      priority_actions: coaching.next_steps || []
    };
  } catch (error) {
    console.error('Coaching generation error:', error);
    throw new Error(`Failed to generate personalized coaching for ${candidateName}: ${error}`);
  }
}