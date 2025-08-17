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

Generate personalized coaching in JSON format:
{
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
          required: ["summary", "immediate_improvements", "next_steps"]
        }
      }
    });

    const coaching = JSON.parse(response.text || '{}');
    
    console.log(`✅ Dynamic coaching generated for: ${candidateName} targeting: ${selectedRole || 'general career advancement'}`);
    
    return {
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