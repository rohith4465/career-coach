import type { ResumeSnapshot, AnalysisResult } from "@shared/schema";
import type { EnhancedCareerPlan } from "@shared/course-schema";
import { searchCourses } from "./course-integration";

export async function generateEnhancedCareerPlan(
  snapshot: ResumeSnapshot,
  analysis: AnalysisResult,
  selectedRole?: string
): Promise<EnhancedCareerPlan> {
  try {
    const currentRole = snapshot.experience?.[0]?.role || "Professional";
    const missingSkills = analysis.missing_keywords || [];
    const currentSkills = [
      ...(snapshot.skills?.technical || []),
      ...(snapshot.skills?.tools || [])
    ];
    
    // Role mapping for structured planning
    const roleMapping: Record<string, string> = {
      "data-analyst": "Data Analyst",
      "full-stack-dev": "Full-Stack Developer",
      "lawyer": "Lawyer",
      "marketing-manager": "Marketing Manager",
      "product-manager": "Product Manager"
    };
    
    const targetRole = selectedRole ? (roleMapping[selectedRole] || selectedRole) : "Professional";
    
    // Calculate readiness score based on actual resume data
    const readinessScore = calculateReadinessScore(snapshot, analysis, selectedRole);
    
    // Get real-time course recommendations
    const courseQuery = missingSkills.length > 0 
      ? missingSkills.slice(0, 3).join(' ')
      : targetRole;
    
    const courses = await searchCourses({ query: courseQuery });
    
    // Generate evidence-based timelines
    const timeline = generateTimeline(snapshot, analysis, targetRole, missingSkills);
    
    // Create portfolio projects based on target role and current skills
    const portfolioProjects = generatePortfolioProjects(targetRole, currentSkills, missingSkills);
    
    // Generate networking strategy
    const networking = generateNetworkingStrategy(targetRole, snapshot);
    
    // Relevant certifications for the target role
    const certifications = generateCertifications(targetRole, missingSkills);
    
    return {
      target_role: targetRole,
      readiness_score: readinessScore,
      timeline,
      courses: courses.map(course => ({
        title: course.title,
        provider: course.provider || 'youtube',
        url: course.url,
        duration: course.duration || 'Variable',
        difficulty: course.difficulty || 'intermediate',
        skills: course.skills || [],
        priority: course.priority || 'medium'
      })),
      skills_gap: missingSkills,
      portfolio_projects: portfolioProjects,
      networking,
      certifications
    };
    
  } catch (error) {
    console.error('Enhanced career plan generation error:', error);
    throw new Error('Failed to generate enhanced career plan');
  }
}

function calculateReadinessScore(
  snapshot: ResumeSnapshot,
  analysis: AnalysisResult,
  selectedRole?: string
): number {
  let score = 50; // Base score
  
  // Experience factor
  const experienceYears = snapshot.experience?.length || 0;
  score += Math.min(experienceYears * 10, 30);
  
  // Skills alignment
  const hasRelevantSkills = snapshot.skills?.technical?.length || 0;
  score += Math.min(hasRelevantSkills * 2, 20);
  
  // Missing keywords penalty
  const missingKeywords = analysis.missing_keywords?.length || 0;
  score -= Math.min(missingKeywords * 3, 30);
  
  // Role-specific adjustments
  if (selectedRole === 'lawyer') {
    const hasLegalEducation = snapshot.education?.some(edu => 
      edu.degree.toLowerCase().includes('law') || 
      edu.degree.toLowerCase().includes('llb')
    );
    if (!hasLegalEducation) score -= 20;
  }
  
  return Math.max(0, Math.min(100, score));
}

function generateTimeline(
  snapshot: ResumeSnapshot,
  analysis: AnalysisResult,
  targetRole: string,
  missingSkills: string[]
) {
  const daily = [
    {
      task: `Study ${missingSkills[0] || 'target role skills'} for 1 hour`,
      duration: "1 hour",
      category: "skill-building"
    },
    {
      task: "Update LinkedIn with new learnings and connections",
      duration: "15 minutes",
      category: "networking"
    },
    {
      task: "Practice coding/role-specific tasks",
      duration: "30 minutes",
      category: "practice"
    }
  ];

  const weekly = [
    {
      goal: `Complete 1 ${targetRole} course module`,
      tasks: [
        "Watch tutorial videos",
        "Complete practical exercises",
        "Take notes and review"
      ],
      timeline: "Week 1-4"
    },
    {
      goal: "Build/update portfolio project",
      tasks: [
        "Plan project features",
        "Implement core functionality",
        "Document and deploy"
      ],
      timeline: "Week 2-6"
    }
  ];

  const monthly = [
    {
      milestone: `Master ${missingSkills.slice(0, 2).join(' and ')}`,
      objectives: [
        "Complete relevant online courses",
        "Build 1 project demonstrating skills",
        "Get feedback from industry professionals"
      ],
      deadline: "Month 1"
    },
    {
      milestone: "Strengthen resume and online presence",
      objectives: [
        "Update resume with new skills",
        "Refresh LinkedIn profile",
        "Start networking with industry professionals"
      ],
      deadline: "Month 2"
    },
    {
      milestone: "Begin active job search",
      objectives: [
        "Apply to 10 relevant positions",
        "Complete portfolio with 3+ projects",
        "Prepare for technical interviews"
      ],
      deadline: "Month 3"
    }
  ];

  const yearly = [
    {
      goal: `Secure ${targetRole} position`,
      quarters: [
        "Q1: Skill building and portfolio development",
        "Q2: Active job search and networking",
        "Q3: Interview preparation and applications",
        "Q4: Job transition and onboarding"
      ],
      outcomes: [
        "Land target role position",
        "Increase salary by 20-40%",
        "Join professional networks in target field"
      ]
    }
  ];

  return { daily, weekly, monthly, yearly };
}

function generatePortfolioProjects(
  targetRole: string,
  currentSkills: string[],
  missingSkills: string[]
) {
  const projectTemplates: Record<string, any[]> = {
    "Full-Stack Developer": [
      {
        name: "E-commerce Web Application",
        description: "Build a complete e-commerce platform with React frontend and Node.js backend",
        skills: ["React", "Node.js", "MongoDB", "Express.js", "JWT Authentication"],
        timeline: "4-6 weeks"
      },
      {
        name: "Real-time Chat Application",
        description: "Create a chat app with WebSocket integration and user authentication",
        skills: ["WebSockets", "React", "Express.js", "Socket.io"],
        timeline: "3-4 weeks"
      }
    ],
    "Data Analyst": [
      {
        name: "Business Intelligence Dashboard",
        description: "Create interactive dashboards analyzing real business data",
        skills: ["Python", "Pandas", "Matplotlib", "SQL", "Tableau"],
        timeline: "3-4 weeks"
      },
      {
        name: "Predictive Analytics Model",
        description: "Build machine learning models to predict business outcomes",
        skills: ["Python", "Scikit-learn", "Data Preprocessing", "Model Evaluation"],
        timeline: "4-5 weeks"
      }
    ],
    "Lawyer": [
      {
        name: "Legal Research Database",
        description: "Create a searchable database of case law and legal precedents",
        skills: ["Legal Research", "Database Design", "Case Analysis"],
        timeline: "6-8 weeks"
      },
      {
        name: "Contract Review Automation",
        description: "Develop templates and checklists for contract review processes",
        skills: ["Contract Law", "Legal Documentation", "Process Automation"],
        timeline: "4-6 weeks"
      }
    ]
  };

  return projectTemplates[targetRole] || [
    {
      name: "Professional Portfolio Website",
      description: "Create a responsive portfolio showcasing your skills and experience",
      skills: ["HTML", "CSS", "JavaScript", "Responsive Design"],
      timeline: "2-3 weeks"
    }
  ];
}

function generateNetworkingStrategy(targetRole: string, snapshot: ResumeSnapshot) {
  return [
    {
      platform: "LinkedIn",
      action: `Connect with ${targetRole}s in your industry`,
      frequency: "5 connections per week"
    },
    {
      platform: "Industry Events",
      action: "Attend virtual/local meetups and conferences",
      frequency: "1-2 events per month"
    },
    {
      platform: "Professional Communities",
      action: "Join relevant Slack/Discord communities",
      frequency: "Participate 3x per week"
    },
    {
      platform: "Informational Interviews",
      action: "Schedule calls with professionals in target role",
      frequency: "1-2 per month"
    }
  ];
}

function generateCertifications(targetRole: string, missingSkills: string[]) {
  const certificationMap: Record<string, any[]> = {
    "Full-Stack Developer": [
      {
        name: "AWS Certified Developer",
        provider: "Amazon Web Services",
        timeline: "2-3 months",
        priority: "high"
      },
      {
        name: "React Developer Certification",
        provider: "Meta",
        timeline: "1-2 months",
        priority: "medium"
      }
    ],
    "Data Analyst": [
      {
        name: "Google Data Analytics Certificate",
        provider: "Google",
        timeline: "3-6 months",
        priority: "high"
      },
      {
        name: "Microsoft Azure Data Fundamentals",
        provider: "Microsoft",
        timeline: "1-2 months",
        priority: "medium"
      }
    ],
    "Lawyer": [
      {
        name: "Patent Agent Certification",
        provider: "USPTO",
        timeline: "6-12 months",
        priority: "high"
      },
      {
        name: "Legal Technology Certificate",
        provider: "Legal Technology Institute",
        timeline: "3-4 months",
        priority: "medium"
      }
    ]
  };

  return certificationMap[targetRole] || [
    {
      name: "Professional Development Certificate",
      provider: "Industry Association",
      timeline: "2-3 months",
      priority: "medium"
    }
  ];
}