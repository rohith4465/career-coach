import { GoogleGenAI } from "@google/genai";
import { ResumeSnapshot, AnalysisResult, CoachingSuggestions } from "@shared/schema";

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || "" });

export async function generatePersonalizedCoaching(
  snapshot: ResumeSnapshot, 
  analysis: AnalysisResult, 
  jobDescription?: string, 
  selectedRole?: string
): Promise<CoachingSuggestions> {
  
  // Enhanced prompt with deeper personalization
  const currentExperience = snapshot.experience?.[0];
  const educationBackground = snapshot.education?.[0];
  const allSkills = [...(snapshot.skills?.technical || []), ...(snapshot.skills?.soft || []), ...(snapshot.skills?.tools || [])];
  
  const prompt = `
You are CareerCoach OS, an AI for resume analysis, ATS simulation, role-fit evaluation, coaching, roadmapping, and career strategy.

ANALYZE THIS SPECIFIC RESUME FOR TRULY PERSONALIZED COACHING:

PERSONAL PROFILE:
Name: ${snapshot.name}
Contact: ${snapshot.email || 'Not provided'} | ${snapshot.phone || 'Not provided'}
${snapshot.links?.length ? `Links: ${snapshot.links.join(', ')}` : 'No professional links provided'}

CURRENT EDUCATION STATUS:
${educationBackground ? 
  `Currently pursuing: ${educationBackground.degree} at ${educationBackground.institute}
   Duration: ${educationBackground.years || 'Ongoing'}` : 
  'No formal education listed'}

CURRENT PROFESSIONAL STANDING:
${currentExperience ? 
  `Most Recent Role: ${currentExperience.role} at ${currentExperience.org}
   Duration: ${currentExperience.duration || 'Duration not specified'}
   Key Responsibilities: ${currentExperience.bullets?.join('; ') || 'Not detailed'}` :
  'No professional experience yet - appears to be entry-level or student'}

COMPLETE SKILL INVENTORY:
Technical Skills: ${snapshot.skills?.technical?.join(', ') || 'None listed'}
Professional Tools: ${snapshot.skills?.tools?.join(', ') || 'None listed'}  
Soft Skills: ${snapshot.skills?.soft?.join(', ') || 'None listed'}

CAREER TRANSITION TARGET:
${selectedRole ? `Targeting: ${selectedRole.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase())} role` : 'General career development'}

PERFORMANCE METRICS FROM ANALYSIS:
- Resume Quality Score: ${analysis.ats_score || analysis.quality_score || 'Not evaluated'}/100
- Identified Strengths: ${analysis.strengths?.join(', ') || 'Analysis pending'}
- Improvement Areas: ${analysis.red_flags?.join(', ') || 'Analysis pending'}
- Missing Industry Keywords: ${analysis.missing_keywords?.join(', ') || 'None identified'}

PROVIDE HIGHLY PERSONALIZED COACHING:

## Career Standing Reality Check
Analyze WHERE THIS SPECIFIC PERSON stands right now. Reference their actual education (${educationBackground?.degree || 'level'}), their specific experience at ${currentExperience?.org || 'their workplace'}, and their exact skill set. Be brutally honest about their readiness level.

## Strategic Action Plan (Top 5 Priorities)
Give 5 specific actions based on THEIR ACTUAL SITUATION:
- Reference their ${currentExperience?.role || 'current role'} experience
- Build on their ${educationBackground?.degree || 'educational background'}  
- Leverage their specific skills: ${allSkills.slice(0, 3).join(', ')}
- Address their transition to ${selectedRole || 'target role'}

## Critical Pitfalls to Avoid (Top 3)
Based on their specific profile, what should ${snapshot.name} absolutely NOT do during this career transition?

## Resume Enhancement Surgery
Take THEIR ACTUAL BULLETS and improve them:
${currentExperience?.bullets?.slice(0, 2).map((bullet, i) => `Original Bullet ${i+1}: "${bullet}"`).join('\n') || 'No specific bullets to improve'}

Rewrite these with metrics, impact, and stronger action verbs.

## Personalized Skill Development Roadmap
Gap analysis between their current skillset (${allSkills.join(', ')}) and ${selectedRole || 'target role'} requirements. What exactly should they learn next?

BE EXTREMELY SPECIFIC. Reference actual companies, roles, skills, and education from their resume. NO GENERIC TEMPLATES.`;

  console.log('🎯 Generating truly personalized coaching for:', snapshot.name, 'targeting:', selectedRole);
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      contents: prompt,
    });

    const aiCoaching = response.text || "";
    
    // Parse AI response into structured format
    const sections = aiCoaching.split('##').filter(section => section.trim());
    let currentStanding = "";
    let whatToDo = "";
    let whatToAvoid = "";
    let bulletImprovements = "";
    let skillGaps = "";
    
    sections.forEach(section => {
      const content = section.trim();
      if (content.toLowerCase().includes('current career standing')) {
        currentStanding = content.replace(/current career standing/i, '').trim();
      } else if (content.toLowerCase().includes('what you should do')) {
        whatToDo = content.replace(/what you should do.*?$/im, '').trim();
      } else if (content.toLowerCase().includes('what you should avoid')) {
        whatToAvoid = content.replace(/what you should avoid.*?$/im, '').trim();
      } else if (content.toLowerCase().includes('bullet point improvements')) {
        bulletImprovements = content.replace(/.*bullet point improvements/i, '').trim();
      } else if (content.toLowerCase().includes('skill gap')) {
        skillGaps = content.replace(/.*skill gap.*?$/im, '').trim();
      }
    });

    // Extract action items from AI response
    const actionItems = whatToDo.split(/\d+\./).filter(item => item.trim()).slice(0, 5);
    const avoidItems = whatToAvoid.split(/\d+\./).filter(item => item.trim()).slice(0, 3);
    
    // Generate personalized summary with enhanced formatting
    const personalizedSummary = `**🎯 Personalized Career Analysis for ${snapshot.name}**

**📊 Current Standing Assessment:**
${currentStanding}

**⚡ Priority Action Plan:**
${actionItems.map((item, index) => `${index + 1}. ${item.trim()}`).join('\n')}

**❌ Critical Mistakes to Avoid:**
${avoidItems.map((item, index) => `• ${item.trim()}`).join('\n')}

**🎓 Skill Development Roadmap:**
${skillGaps}

**✍️ Resume Enhancement Plan:**
${bulletImprovements}

**💡 Next Steps:** 
Based on your ${currentExperience?.role || 'current position'} at ${currentExperience?.org || 'your organization'} and your ${educationBackground?.degree || 'educational background'}, focus on the action items above to accelerate your transition to ${selectedRole ? selectedRole.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'your target role'}.`;

    // Create evidence-based coaching tips using actual resume data
    const evidenceBasedTips = [];
    
    // Add personalized tips based on actual data
    if (currentStanding) {
      evidenceBasedTips.push(`Focus on addressing your current standing: ${currentStanding.substring(0, 100)}...`);
    }
    
    if (actionItems.length > 0) {
      evidenceBasedTips.push(...actionItems.slice(0, 3).map(item => item.trim()));
    }
    
    // Add specific bullet point improvements from AI analysis
    const bulletRewrites = [];
    if (bulletImprovements && snapshot.experience?.length > 0) {
      const firstExp = snapshot.experience[0];
      if (firstExp.bullets && firstExp.bullets.length > 0) {
        bulletRewrites.push({
          old: firstExp.bullets[0],
          new: `Enhanced version: ${bulletImprovements.substring(0, 150)}...`
        });
      }
    }
    
    // Generate personalized headline suggestions
    const name = snapshot.name || 'Professional';
    const currentRole = snapshot.experience?.[0]?.role || 'Professional';
    const targetRoleName = selectedRole ? selectedRole.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'Next Level Professional';
    
    const headlineSuggestions = [
      `${name.split(' ')[0]} • ${currentRole} → ${targetRoleName} Transition Specialist`,
      `${targetRoleName} Professional | ${snapshot.education?.[0]?.degree || 'Educated'} Background`,
      `Experienced ${currentRole} | Advancing to ${targetRoleName} Excellence`
    ];

    return {
      summary: personalizedSummary,
      bullet_rewrites: bulletRewrites.length > 0 ? bulletRewrites : [
        {
          old: "Sample experience",
          new: "Led impactful projects with measurable results"
        }
      ],
      role_specific_tips: evidenceBasedTips.length > 0 ? evidenceBasedTips : [
        "Add specific achievements to your experience",
        "Quantify your impact with numbers and metrics",
        "Align your skills with target role requirements"
      ],
      headline_suggestions: headlineSuggestions
    };
    
  } catch (error) {
    console.error('❌ AI Coaching generation error:', error);
    // Fallback coaching if AI system fails
    return {
      summary: `**Personalized Analysis for ${snapshot.name}** - AI coaching system temporarily unavailable. Focus on adding quantifiable achievements and strong action verbs to your resume.`,
      bullet_rewrites: [
        {
          old: "Sample experience",
          new: "Led impactful projects with measurable results"
        }
      ],
      role_specific_tips: [
        "Add specific achievements to your experience",
        "Quantify your impact with numbers and metrics",
        "Align your skills with target role requirements"
      ],
      headline_suggestions: [
        "Results-Driven Professional | Delivering Excellence Through Innovation",
        "Experienced Specialist | Transforming Challenges into Opportunities"
      ]
    };
  }
}