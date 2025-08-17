import type { ResumeSnapshot, AnalysisResult } from "@shared/schema";

// Patterns that indicate generic/template content
const GENERIC_PATTERNS = [
  /earn\s+\d{1,2}\s*[-–]\s*\d{1,2}%/i,  // salary ranges
  /\buniversal truth\b/i,
  /\b84%\b|\b75%\b|\b3x\b/i,            // catchy generic stats
  /\bglassdoor\b|\blevels\.fyi\b/i,     // salary sites
  /\btypically earn\b/i,
  /\bmarket average\b/i,
  /\bindustry standard\b/i,
  /\bmost professionals\b/i
];

export function isGeneric(text: string): boolean {
  return GENERIC_PATTERNS.some(pattern => pattern.test(text));
}

export function hasEvidence(
  text: string, 
  gaps: string[], 
  missingKeywords: string[], 
  resume: ResumeSnapshot
): boolean {
  // Ensure text is a string and handle undefined/null cases
  if (!text || typeof text !== 'string') {
    return false;
  }
  const textLower = text.toLowerCase();
  const tokens = textLower.match(/[a-zA-Z][a-zA-Z\-]{2,}/g) || [];
  
  // Check if it mentions missing keywords
  const missingSet = new Set(missingKeywords.map(k => k.toLowerCase()));
  if (tokens.some(token => missingSet.has(token))) {
    return true;
  }
  
  // Check if it references resume content
  const resumeTerms = new Set<string>();
  
  // Add skills
  resume.skills?.technical?.forEach(skill => resumeTerms.add(skill.toLowerCase()));
  resume.skills?.tools?.forEach(tool => resumeTerms.add(tool.toLowerCase()));
  resume.skills?.soft?.forEach(skill => resumeTerms.add(skill.toLowerCase()));
  
  // Add experience terms
  resume.experience?.forEach(exp => {
    resumeTerms.add(exp.role.toLowerCase());
    resumeTerms.add(exp.org.toLowerCase());
  });
  
  // Add education terms
  resume.education?.forEach(edu => {
    resumeTerms.add(edu.degree.toLowerCase());
    resumeTerms.add(edu.institute.toLowerCase());
  });
  
  return tokens.some(token => resumeTerms.has(token));
}

export function generateRuleBasedTips(
  resume: ResumeSnapshot,
  analysis: AnalysisResult,
  roleTemplate?: string
): string[] {
  const tips: string[] = [];
  const missing = analysis.missing_keywords || [];
  const gaps = analysis.red_flags || []; // Using red_flags as gaps
  const skills = resume.skills || { technical: [], tools: [], soft: [] };
  const hasLinks = resume.links && resume.links.length > 0;
  
  // Missing keywords tip
  if (missing.length > 0) {
    tips.push(`Add these JD terms in Summary/Skills because they are missing: ${missing.slice(0, 6).join(', ')}.`);
  }
  
  // Quantification tip
  if (gaps.some(g => g.toLowerCase().includes('quantify') || g.toLowerCase().includes('metrics'))) {
    tips.push("Add %/#/time metrics to your latest role bullets because current bullets have no numbers.");
  }
  
  // Role-specific tips
  if (roleTemplate === "lawyer") {
    const hasLLB = resume.education?.some(edu => 
      edu.degree.toLowerCase().includes('llb') || 
      edu.degree.toLowerCase().includes('law')
    ) || false;
    
    if (!hasLLB) {
      tips.push("State 'Patent Agent track' or 'LLB plan' because an LLB is required to practice; it's not in your education.");
    }
  }
  
  // Tools optimization
  if (skills.tools && skills.tools.length > 3) {
    const topTools = skills.tools.slice(0, 3).join(', ');
    tips.push(`Keep only role-relevant tools up top (e.g., ${topTools}) and move others to a subsection to improve ATS focus.`);
  }
  
  // Portfolio link
  if (!hasLinks) {
    tips.push("Add LinkedIn/portfolio link in contact because no links were found.");
  }
  
  // Experience strengthening
  if (resume.experience && resume.experience.length > 0) {
    const latestRole = resume.experience[0];
    tips.push(`Strengthen your ${latestRole.role} bullets with specific achievements because generic descriptions reduce impact.`);
  }
  
  return tips.slice(0, 5);
}

export function generateRuleBasedActionPlan(
  resume: ResumeSnapshot,
  analysis: AnalysisResult,
  roleTemplate?: string
): string[] {
  const missing = analysis.missing_keywords?.slice(0, 5) || [];
  const currentRole = resume.experience?.[0]?.role || "current role";
  
  return [
    `Rewrite Summary for the target role using ${missing.length} missing keywords: ${missing.join(', ')}.`,
    `Quantify at least 3 achievements in your ${currentRole} bullets with specific numbers.`,
    "Create 1 portfolio artifact (case study, project demo, or sample work) relevant to target role.",
    "Ask a mentor or industry contact for feedback on your updated resume and revise accordingly.",
    "Tailor resume for 5 specific job postings; track application results and adjust strategy.",
    "Add one relevant certificate or complete an online course to fill the largest skill gap.",
    "Refresh LinkedIn with the same keywords from your resume; ensure consistency across platforms."
  ];
}

export function sanitizeCoaching(
  coaching: any,
  gaps: string[],
  missingKeywords: string[],
  resume: ResumeSnapshot,
  analysis: AnalysisResult,
  roleTemplate?: string
) {
  // Filter out generic tips
  const validTips = (coaching.bullet_improvements || []).filter((tip: string) => 
    !isGeneric(tip) && hasEvidence(tip, gaps, missingKeywords, resume)
  );
  
  // Generate rule-based tips to fill gaps
  const ruleTips = generateRuleBasedTips(resume, analysis, roleTemplate);
  
  // Combine and ensure we have exactly 5 tips
  const allTips = [...validTips, ...ruleTips];
  coaching.bullet_improvements = allTips.slice(0, 5);
  
  // Ensure action plan is evidence-based
  if (!coaching.action_plan || coaching.action_plan.length < 7) {
    coaching.action_plan = generateRuleBasedActionPlan(resume, analysis, roleTemplate);
  }
  
  // Generate relevant keyword pack based on resume background
  const educationKeywords = resume.education?.[0]?.degree?.includes('Construction') || resume.education?.[0]?.degree?.includes('Civil') ? 
    ['Project Management', 'Construction Planning', 'Site Engineering', 'Quality Control', 'AutoCAD', 'Primavera P6', 'IS Codes', 'Structural Analysis', 'Construction Materials', 'Risk Assessment', 'BIM', 'Cost Estimation', 'Safety Management', 'Concrete Technology', 'Steel Structures'] :
    missingKeywords.slice(0, 15);
  
  coaching.keyword_pack = [...new Set([...educationKeywords, ...missingKeywords])].slice(0, 15);
  
  return coaching;
}