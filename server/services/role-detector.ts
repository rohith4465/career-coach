import type { ResumeSnapshot } from "@shared/schema";

export interface RoleDetectionResult {
  currentRole: string;
  confidence: number;
  source: "experience" | "education" | "projects" | "fallback";
  details: string;
}

export interface ReadinessScore {
  score: number;
  level: "Good time to switch" | "Prepare 1-3 months, then switch" | "Build base first, start with bridge roles";
  factors: {
    skillsOverlap: number;
    credentialGap: number;
    experienceAlignment: number;
    runway: number;
    quickWins: number;
  };
  reasons: string[];
}

// Comprehensive role normalization mapping
const ROLE_MAPPING: Record<string, string> = {
  // Software Engineering variants
  "sde": "Software Engineer",
  "software developer": "Software Engineer",
  "software engineer": "Software Engineer",
  "full stack developer": "Software Engineer",
  "full-stack developer": "Software Engineer",
  "backend developer": "Software Engineer",
  "frontend developer": "Software Engineer",
  "web developer": "Software Engineer",
  "application developer": "Software Engineer",
  "systems engineer": "Software Engineer",
  "programmer": "Software Engineer",
  
  // Data roles
  "data analyst": "Data Analyst",
  "business analyst": "Data Analyst",
  "bi analyst": "Data Analyst",
  "analytics specialist": "Data Analyst",
  "data scientist": "Data Scientist",
  "ml engineer": "ML Engineer",
  "machine learning engineer": "ML Engineer",
  "ai engineer": "ML Engineer",
  
  // Product & Management
  "product manager": "Product Manager",
  "program manager": "Product Manager",
  "project manager": "Project Manager",
  "technical lead": "Technical Lead",
  "team lead": "Technical Lead",
  
  // Marketing & Sales
  "marketing manager": "Marketing Manager",
  "digital marketing": "Marketing Manager",
  "sales executive": "Sales Manager",
  "business development": "Business Development",
  
  // Design
  "ui designer": "UI/UX Designer",
  "ux designer": "UI/UX Designer",
  "graphic designer": "Designer",
  
  // Legal
  "lawyer": "Lawyer",
  "advocate": "Lawyer",
  "legal counsel": "Lawyer",
  "patent agent": "Patent Agent",
  
  // Finance
  "financial analyst": "Financial Analyst",
  "accountant": "Accountant",
  "consultant": "Consultant"
};

export function normalizeTitle(title: string): string {
  const normalized = title.toLowerCase().trim();
  
  // Direct mapping
  if (ROLE_MAPPING[normalized]) {
    return ROLE_MAPPING[normalized];
  }
  
  // Pattern matching for compound titles
  if (normalized.includes("software") || normalized.includes("developer") || 
      normalized.includes("engineer") || normalized.includes("sde")) {
    return "Software Engineer";
  }
  
  if (normalized.includes("data") && (normalized.includes("analyst") || normalized.includes("scientist"))) {
    return "Data Analyst";
  }
  
  if (normalized.includes("machine learning") || normalized.includes("ml") || 
      normalized.includes("ai")) {
    return "ML Engineer";
  }
  
  if (normalized.includes("product") && normalized.includes("manager")) {
    return "Product Manager";
  }
  
  if (normalized.includes("marketing")) {
    return "Marketing Manager";
  }
  
  if (normalized.includes("legal") || normalized.includes("law")) {
    return "Lawyer";
  }
  
  // Return capitalized version if no mapping found
  return title.split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function inferCurrentRole(snapshot: ResumeSnapshot): RoleDetectionResult {
  const experiences = snapshot.experience || [];
  
  // Strategy 1: Find current role from experience
  if (experiences.length > 0) {
    // Look for current role indicators
    const currentExp = experiences.find(exp => 
      exp.duration.toLowerCase().includes('present') ||
      exp.duration.toLowerCase().includes('current') ||
      exp.duration.toLowerCase().includes('ongoing')
    );
    
    if (currentExp) {
      return {
        currentRole: normalizeTitle(currentExp.role),
        confidence: 0.95,
        source: "experience",
        details: `Current role at ${currentExp.org}`
      };
    }
    
    // Otherwise use most recent role (first in array)
    const latestExp = experiences[0];
    return {
      currentRole: normalizeTitle(latestExp.role),
      confidence: 0.85,
      source: "experience",
      details: `Most recent role at ${latestExp.org}`
    };
  }
  
  // Strategy 2: Infer from education if no experience
  const education = snapshot.education || [];
  if (education.length > 0) {
    const latestEd = education[0];
    const degree = latestEd.degree.toLowerCase();
    
    if (degree.includes('computer') || degree.includes('software') || 
        degree.includes('engineering') || degree.includes('cs') || degree.includes('cse')) {
      return {
        currentRole: "Software Engineer",
        confidence: 0.6,
        source: "education",
        details: `Inferred from ${latestEd.degree} degree`
      };
    }
    
    if (degree.includes('data') || degree.includes('statistics') || degree.includes('analytics')) {
      return {
        currentRole: "Data Analyst",
        confidence: 0.6,
        source: "education",
        details: `Inferred from ${latestEd.degree} degree`
      };
    }
    
    if (degree.includes('business') || degree.includes('management') || degree.includes('mba')) {
      return {
        currentRole: "Business Analyst",
        confidence: 0.6,
        source: "education",
        details: `Inferred from ${latestEd.degree} degree`
      };
    }
    
    if (degree.includes('law') || degree.includes('llb') || degree.includes('legal')) {
      return {
        currentRole: "Lawyer",
        confidence: 0.7,
        source: "education",
        details: `Inferred from ${latestEd.degree} degree`
      };
    }
  }
  
  // Strategy 3: Infer from skills
  const skills = [
    ...(snapshot.skills?.technical || []),
    ...(snapshot.skills?.tools || [])
  ].map(s => s.toLowerCase());
  
  const hasWebSkills = skills.some(s => 
    s.includes('javascript') || s.includes('react') || s.includes('html') || 
    s.includes('css') || s.includes('node') || s.includes('angular')
  );
  
  const hasDataSkills = skills.some(s => 
    s.includes('python') || s.includes('sql') || s.includes('tableau') || 
    s.includes('excel') || s.includes('analytics') || s.includes('pandas')
  );
  
  if (hasWebSkills) {
    return {
      currentRole: "Software Engineer",
      confidence: 0.5,
      source: "projects",
      details: "Inferred from web development skills"
    };
  }
  
  if (hasDataSkills) {
    return {
      currentRole: "Data Analyst",
      confidence: 0.5,
      source: "projects",
      details: "Inferred from data analysis skills"
    };
  }
  
  // Fallback
  return {
    currentRole: "Student / Fresher",
    confidence: 0.3,
    source: "fallback",
    details: "No clear role indicators found"
  };
}

export function calculateReadinessScore(
  snapshot: ResumeSnapshot,
  currentRole: string,
  targetRole: string,
  jobDescription?: string
): ReadinessScore {
  let skillsOverlap = 0;
  let credentialGap = 25;
  let experienceAlignment = 0;
  let runway = 10; // Default assume 3+ months available
  let quickWins = 5; // Default some preparation done
  
  const reasons: string[] = [];
  
  // Skills overlap calculation (40%)
  const resumeSkills = [
    ...(snapshot.skills?.technical || []),
    ...(snapshot.skills?.soft || []),
    ...(snapshot.skills?.tools || [])
  ].map(s => s.toLowerCase());
  
  // Define target role skill requirements
  const targetSkillMap: Record<string, string[]> = {
    "Software Engineer": ["javascript", "python", "react", "node", "git", "sql", "html", "css"],
    "Data Analyst": ["python", "sql", "excel", "tableau", "analytics", "statistics", "pandas"],
    "Product Manager": ["analytics", "project management", "stakeholder", "strategy", "roadmap"],
    "Marketing Manager": ["marketing", "analytics", "social media", "content", "campaigns"],
    "Lawyer": ["legal research", "drafting", "litigation", "contracts", "compliance"],
    "Patent Agent": ["patent drafting", "ip law", "technical writing", "prior art"]
  };
  
  const targetSkills = targetSkillMap[targetRole] || [];
  if (targetSkills.length > 0) {
    const matches = targetSkills.filter(skill => 
      resumeSkills.some(resumeSkill => resumeSkill.includes(skill))
    );
    skillsOverlap = Math.min(40, (matches.length / targetSkills.length) * 40);
    
    if (skillsOverlap >= 30) {
      reasons.push(`Strong skill alignment: ${matches.length}/${targetSkills.length} key skills match`);
    } else if (skillsOverlap >= 15) {
      reasons.push(`Moderate skill overlap, focus on developing missing skills`);
    } else {
      reasons.push(`Significant skill gap - consider foundational courses first`);
    }
  }
  
  // Credential gap assessment (25%)
  const requiresSpecificDegree = ["Lawyer"].includes(targetRole);
  const education = snapshot.education || [];
  
  if (requiresSpecificDegree && targetRole === "Lawyer") {
    const hasLawDegree = education.some(ed => 
      ed.degree.toLowerCase().includes('law') || 
      ed.degree.toLowerCase().includes('llb')
    );
    if (!hasLawDegree) {
      credentialGap = 0;
      reasons.push("LLB degree required for legal practice - consider 3-year program or Patent Agent alternative");
    } else {
      credentialGap = 25;
      reasons.push("Legal education credentials are excellent foundation");
    }
  }
  
  // Experience alignment (20%)
  const experiences = snapshot.experience || [];
  if (experiences.length > 0) {
    const relevantExp = experiences.filter(exp => 
      exp.role.toLowerCase().includes(targetRole.toLowerCase().split(' ')[0]) ||
      exp.bullets?.some(bullet => 
        targetSkills.some(skill => bullet.toLowerCase().includes(skill))
      )
    );
    
    experienceAlignment = Math.min(20, (relevantExp.length / experiences.length) * 20);
    
    if (experienceAlignment >= 15) {
      reasons.push(`Excellent experience alignment with ${relevantExp.length} relevant roles`);
    } else if (experienceAlignment >= 10) {
      reasons.push(`Some transferable experience, highlight relevant projects`);
    }
  } else {
    reasons.push("No professional experience - focus on projects and internships");
  }
  
  const totalScore = skillsOverlap + credentialGap + experienceAlignment + runway + quickWins;
  
  let level: ReadinessScore["level"];
  if (totalScore >= 70) {
    level = "Good time to switch";
    reasons.unshift("You're well-positioned for this transition");
  } else if (totalScore >= 50) {
    level = "Prepare 1-3 months, then switch";
    reasons.unshift("Strong foundation, targeted preparation needed");
  } else {
    level = "Build base first, start with bridge roles";
    reasons.unshift("Focus on building core competencies first");
  }
  
  return {
    score: Math.round(totalScore),
    level,
    factors: {
      skillsOverlap: Math.round(skillsOverlap),
      credentialGap,
      experienceAlignment: Math.round(experienceAlignment),
      runway,
      quickWins
    },
    reasons: reasons.slice(0, 4) // Keep top 4 reasons
  };
}

// Special career path guidance for complex transitions
export function getCareerPathGuidance(currentRole: string, targetRole: string): {
  isComplexTransition: boolean;
  pathOptions: Array<{
    name: string;
    timeline: string;
    requirements: string[];
    description: string;
  }>;
} {
  // Handle CSE → Law transition specifically
  if (currentRole.includes("Software") && targetRole === "Lawyer") {
    return {
      isComplexTransition: true,
      pathOptions: [
        {
          name: "Full Lawyer Track",
          timeline: "3-4 years",
          requirements: ["3-year LLB program", "Bar enrollment", "AIBE exam"],
          description: "Complete legal education to practice as advocate in courts"
        },
        {
          name: "Patent Agent Track",
          timeline: "3-6 months",
          requirements: ["Patent Agent Exam (DPIIT)", "Technical background (✓)"],
          description: "Use CS background for patent drafting - no LLB required"
        },
        {
          name: "Legal Tech Bridge",
          timeline: "2-4 months",
          requirements: ["Contract Management certification", "Privacy/Compliance courses"],
          description: "Legal operations role leveraging tech skills, parallel LLB option"
        }
      ]
    };
  }
  
  // Add more complex transitions as needed
  return {
    isComplexTransition: false,
    pathOptions: []
  };
}