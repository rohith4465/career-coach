import { GoogleGenAI } from "@google/genai";
import { ResumeSnapshot, AnalysisResult, CoachingSuggestions } from "@shared/schema";

const ai = new GoogleGenAI({ apiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || "" });

export async function generatePersonalizedCoaching(
  snapshot: ResumeSnapshot, 
  analysis: AnalysisResult, 
  jobDescription?: string, 
  selectedRole?: string
): Promise<CoachingSuggestions> {
  
  const prompt = `
You are CareerCoach OS, an AI for resume analysis, ATS simulation, role-fit evaluation, coaching, roadmapping, and career strategy.

ANALYZE THIS SPECIFIC RESUME:
Name: ${snapshot.name}
Email: ${snapshot.email || 'Not provided'}
Phone: ${snapshot.phone || 'Not provided'}

EDUCATION:
${snapshot.education?.map(edu => `- ${edu.degree} at ${edu.institute} (${edu.years || 'Duration not specified'})`).join('\n') || 'No education data'}

EXPERIENCE:
${snapshot.experience?.map(exp => `
Company: ${exp.org}
Role: ${exp.role}
Duration: ${exp.duration || 'Not specified'}
Responsibilities: ${exp.bullets?.join('; ') || 'Not specified'}
`).join('\n') || 'No work experience yet'}

TECHNICAL SKILLS: ${snapshot.skills?.technical?.join(', ') || 'Not specified'}
SOFT SKILLS: ${snapshot.skills?.soft?.join(', ') || 'Not specified'}
TOOLS: ${snapshot.skills?.tools?.join(', ') || 'Not specified'}

TARGET ROLE: ${selectedRole ? selectedRole.replace('-', ' ').replace(/\b\w/g, l => l.toUpperCase()) : 'Career development guidance'}

ANALYSIS RESULTS:
- ATS Score: ${analysis.ats_score || analysis.quality_score || 'Not scored'}
- Key Strengths: ${analysis.strengths?.join(', ') || 'To be determined'}
- Areas for Improvement: ${analysis.red_flags?.join(', ') || 'To be determined'}
- Missing Keywords: ${analysis.missing_keywords?.join(', ') || 'None identified'}

PROVIDE PERSONALIZED COACHING IN THIS EXACT FORMAT:

## Current Career Standing
Based on the actual resume data, analyze exactly where this person stands right now in their career journey. Be specific about their education level, experience, and current capabilities.

## What You Should Do (Top 5 Priority Actions)
Provide 5 specific, actionable recommendations based on their actual background and target role. Reference specific elements from their resume.

## What You Should Avoid (Top 3 Critical Mistakes)
Identify 3 specific things they should avoid based on their current profile and target career path.

## Evidence-Based Bullet Point Improvements
Take their actual experience bullets and rewrite 2-3 of them with specific improvements, numbers, and impact metrics.

## Skill Gap Analysis
Based on their current skills vs target role requirements, identify exactly what they need to learn or improve.

Be extremely specific and reference actual data from their resume. NO GENERIC ADVICE.`;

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
    
    // Generate personalized summary
    const personalizedSummary = `**Personalized Career Analysis for ${snapshot.name}**

**Where You Stand Right Now:**
${currentStanding}

**Immediate Action Plan:**
${actionItems.map((item, index) => `${index + 1}. ${item.trim()}`).join('\n')}

**Critical Things to Avoid:**
${avoidItems.map((item, index) => `• ${item.trim()}`).join('\n')}

**Skill Development Priorities:**
${skillGaps}

**Resume Enhancement Suggestions:**
${bulletImprovements}`;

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