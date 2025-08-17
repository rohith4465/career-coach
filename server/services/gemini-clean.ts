import { GoogleGenAI } from "@google/genai";
import type { 
  ResumeSnapshot, 
  AnalysisResult, 
  CoachingSuggestions, 
  CareerPlan 
} from "@shared/schema";

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || "" });

export async function analyzeResumeWithJD(snapshot: ResumeSnapshot, jobDescription: string): Promise<AnalysisResult> {
  const prompt = `You are an ATS expert. Analyze how well this SPECIFIC resume matches the job requirements.

CANDIDATE PROFILE:
Name: ${snapshot.name || snapshot.basic_info?.name || 'Candidate'}
Current Role: ${snapshot.experience?.[0]?.title || snapshot.experience?.[0]?.role || 'Entry Level'}
Company: ${snapshot.experience?.[0]?.company || snapshot.experience?.[0]?.org || 'No experience'}
Education: ${snapshot.education?.[0]?.degree} from ${snapshot.education?.[0]?.institution || snapshot.education?.[0]?.institute}

CANDIDATE'S ACTUAL SKILLS:
${snapshot.skills?.technical?.join(', ') || 'No technical skills listed'}

CANDIDATE'S ACTUAL EXPERIENCE:
${snapshot.experience?.map(exp => 
  `${exp.title} at ${exp.company}: ${exp.description?.join('. ')}`
).join('\n') || 'No experience details'}

JOB REQUIREMENTS:
${jobDescription}

Provide JSON analysis of how ${snapshot.name || snapshot.basic_info?.name || 'the candidate'}'s specific background matches this job:
{
  "ats_score": [0-100 match score],
  "match_percentage": [percentage of job requirements they meet],
  "strengths": [specific strengths from their background that match],
  "red_flags": [specific gaps or mismatches],
  "missing_keywords": [exact keywords from job they're missing],
  "recommendations": [specific actions they should take],
  "keyword_density": [percentage of job keywords they have],
  "section_scores": {
    "experience": [how well their experience matches],
    "skills": [how well their skills match],
    "education": [how well their education matches],
    "projects": [how well their projects match]
  }
}

Reference their actual work at ${snapshot.experience?.[0]?.company} and their ${snapshot.education?.[0]?.degree} degree.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            ats_score: { type: "number" },
            match_percentage: { type: "number" },
            strengths: { type: "array", items: { type: "string" } },
            red_flags: { type: "array", items: { type: "string" } },
            missing_keywords: { type: "array", items: { type: "string" } },
            recommendations: { type: "array", items: { type: "string" } },
            keyword_density: { type: "number" },
            section_scores: {
              type: "object",
              properties: {
                experience: { type: "number" },
                skills: { type: "number" },
                education: { type: "number" },
                projects: { type: "number" }
              }
            }
          },
          required: ["ats_score", "match_percentage", "strengths", "red_flags"]
        }
      }
    });
    
    const result = JSON.parse(response.text || '{}');
    console.log('✅ Dynamic ATS analysis generated for:', snapshot.basic_info?.name);
    return result;
  } catch (error) {
    console.error('ATS analysis error:', error);
    throw new Error('Failed to generate personalized ATS analysis');
  }
}

export async function analyzeResumeQuality(snapshot: ResumeSnapshot): Promise<AnalysisResult> {
  const prompt = `You are an expert resume analyst. Analyze this SPECIFIC resume for quality and provide actionable insights.

RESUME DATA:
Name: ${snapshot.name || snapshot.basic_info?.name || 'Not provided'}
Email: ${snapshot.email || snapshot.basic_info?.email || 'Not provided'}
Phone: ${snapshot.phone || snapshot.basic_info?.phone || 'Not provided'}
Location: ${snapshot.location || snapshot.basic_info?.location || 'Not provided'}

EXPERIENCE:
${snapshot.experience?.map(exp => 
  `• ${exp.title} at ${exp.company} (${exp.duration})
   Achievements: ${exp.description?.join('; ') || 'No details provided'}`
).join('\n') || 'No experience listed'}

EDUCATION:
${snapshot.education?.map(edu => 
  `• ${edu.degree} from ${edu.institution}
   Graduation: ${edu.graduation_date || 'Not specified'}`
).join('\n') || 'No education listed'}

SKILLS:
Technical: ${snapshot.skills?.technical?.join(', ') || 'None listed'}
Soft Skills: ${snapshot.skills?.soft?.join(', ') || 'None listed'}
Languages: ${snapshot.skills?.languages?.join(', ') || 'None listed'}

PROJECTS:
${snapshot.projects?.map(proj => 
  `• ${proj.title}: ${proj.description}
   Technologies: ${proj.technologies?.join(', ')}`
).join('\n') || 'No projects listed'}

Analyze this person's ACTUAL resume and provide JSON response with:
{
  "overall_score": [0-100 based on completeness, impact, and presentation],
  "strengths": [3-5 specific strengths based on their actual content],
  "red_flags": [specific issues found in their resume],
  "missing_keywords": [relevant keywords they should add based on their field],
  "recommendations": [5 specific improvements for this person],
  "section_scores": {
    "experience": [0-100], 
    "skills": [0-100], 
    "education": [0-100], 
    "projects": [0-100]
  }
}

Be specific to their actual background - reference their degree (${snapshot.education?.[0]?.degree}), their experience at (${snapshot.experience?.[0]?.company}), and their specific skills.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            overall_score: { type: "number" },
            strengths: { type: "array", items: { type: "string" } },
            red_flags: { type: "array", items: { type: "string" } },
            missing_keywords: { type: "array", items: { type: "string" } },
            recommendations: { type: "array", items: { type: "string" } },
            section_scores: {
              type: "object",
              properties: {
                experience: { type: "number" },
                skills: { type: "number" },
                education: { type: "number" },
                projects: { type: "number" }
              }
            }
          },
          required: ["overall_score", "strengths", "red_flags"]
        }
      }
    });
    
    const result = JSON.parse(response.text || '{}');
    console.log('✅ Dynamic analysis generated for:', snapshot.name || snapshot.basic_info?.name || 'candidate');
    return result;
  } catch (error) {
    console.error('Quality analysis error:', error);
    throw new Error('Failed to generate personalized analysis');
  }
}

export async function generateCareerPlan(
  snapshot: ResumeSnapshot, 
  analysis: AnalysisResult, 
  coaching?: CoachingSuggestions, 
  selectedRole?: string
): Promise<CareerPlan> {
  
  const candidateName = snapshot.basic_info?.name || 'Candidate';
  const currentExperience = snapshot.experience?.[0];
  const education = snapshot.education?.[0];
  const targetRole = selectedRole ? selectedRole.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'Advanced Professional';
  
  const prompt = `You are a career strategist. Create a truly personalized career plan for this specific person.

CANDIDATE PROFILE:
Name: ${candidateName}
Current Position: ${currentExperience?.title || 'Entry Level'}
Company: ${currentExperience?.company || 'No current employment'}
Education: ${education?.degree} from ${education?.institution}
Experience Level: ${currentExperience?.duration || 'New to workforce'}

CURRENT SKILLS:
${snapshot.skills?.technical?.join(', ') || 'No technical skills listed'}

CAREER GOAL: ${targetRole}

ANALYSIS RESULTS:
Current Score: ${analysis.overall_score || analysis.ats_score || 'N/A'}/100
Strengths: ${analysis.strengths?.join(', ') || 'Not analyzed'}
Gaps: ${analysis.red_flags?.join(', ') || 'Not identified'}
Missing Keywords: ${analysis.missing_keywords?.join(', ') || 'None'}

Create a personalized career plan in JSON format:
{
  "summary": "Career transition plan specifically for this person",
  "current_assessment": {
    "strengths": ["specific strengths from their background"],
    "gaps": ["specific gaps they need to address"],
    "market_position": "their current standing in the market"
  },
  "three_month_plan": {
    "immediate_actions": ["specific actions for their situation"],
    "skill_development": ["skills they need based on their background"],
    "networking": ["networking strategies for their field"],
    "applications": ["application strategies for their target role"]
  },
  "six_month_goals": ["specific milestones for this person"],
  "learning_resources": [
    {
      "category": "Technical Skills",
      "resources": ["specific courses/certifications they need"]
    },
    {
      "category": "Industry Knowledge", 
      "resources": ["resources specific to their target field"]
    }
  ]
}

Base everything on their actual background: ${education?.degree} from ${education?.institution}, experience at ${currentExperience?.company}, targeting ${targetRole}.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            summary: { type: "string" },
            current_assessment: {
              type: "object",
              properties: {
                strengths: { type: "array", items: { type: "string" } },
                gaps: { type: "array", items: { type: "string" } },
                market_position: { type: "string" }
              }
            },
            three_month_plan: {
              type: "object",
              properties: {
                immediate_actions: { type: "array", items: { type: "string" } },
                skill_development: { type: "array", items: { type: "string" } },
                networking: { type: "array", items: { type: "string" } },
                applications: { type: "array", items: { type: "string" } }
              }
            },
            six_month_goals: { type: "array", items: { type: "string" } },
            learning_resources: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  category: { type: "string" },
                  resources: { type: "array", items: { type: "string" } }
                }
              }
            }
          },
          required: ["summary", "current_assessment", "three_month_plan"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    console.log(`✅ Dynamic career plan generated for: ${candidateName} targeting: ${targetRole}`);
    
    return {
      summary: result.summary || "Personalized career plan generated",
      current_assessment: result.current_assessment || {
        strengths: ["Analysis pending"],
        gaps: ["Assessment in progress"],
        market_position: "Evaluation ongoing"
      },
      three_month_plan: result.three_month_plan || {
        immediate_actions: ["Career plan being finalized"],
        skill_development: ["Skill assessment ongoing"],
        networking: ["Network strategy development"],
        applications: ["Application strategy planning"]
      },
      six_month_goals: result.six_month_goals || ["Goals being determined"],
      learning_resources: result.learning_resources || [{
        category: "General Development",
        resources: ["Resources being compiled"]
      }]
    };
  } catch (error) {
    console.error('Career plan generation error:', error);
    throw new Error(`Failed to generate personalized career plan for ${candidateName}: ${error}`);
  }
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