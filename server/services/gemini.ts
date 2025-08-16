import * as fs from "fs";
import { GoogleGenAI, Modality } from "@google/genai";
import { type ResumeSnapshot, type AnalysisResult, type CoachingSuggestions, type CareerPlan, ROLE_TEMPLATES } from "@shared/schema";

// This API key is from Gemini Developer API Key, not vertex AI API Key
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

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
  // Rule-based coaching system - completely free, no external APIs needed
  try {
    const resumeText = `${snapshot.name} ${snapshot.email} ${snapshot.experience?.map(e => e.bullets?.join(' ')).join(' ')} ${snapshot.skills?.technical?.join(' ')} ${snapshot.skills?.soft?.join(' ')} ${snapshot.skills?.tools?.join(' ')}`.toLowerCase();
    
    // Extract keywords from job description
    const jdKeywords = jobDescription 
      ? jobDescription.toLowerCase().split(/\W+/).filter(w => w.length > 3 && !['the', 'and', 'for', 'with', 'you', 'will', 'are', 'this', 'that', 'have', 'from', 'they', 'been', 'your', 'our', 'can', 'all', 'would', 'there', 'what', 'about', 'which', 'when', 'make', 'like', 'into', 'time', 'work', 'also', 'than', 'only', 'very', 'well', 'may'].includes(w))
      : [];
    
    // Find missing keywords
    const missingKeywords = jdKeywords.filter(kw => !resumeText.includes(kw)).slice(0, 8);
    
    // Weak action verbs to avoid
    const weakVerbs = ['worked', 'helped', 'did', 'was responsible', 'assisted', 'participated', 'involved in', 'dealt with'];
    const foundWeakVerbs = weakVerbs.filter(verb => resumeText.includes(verb));
    
    // Strong action verbs to suggest
    const strongVerbs = ['Led', 'Developed', 'Implemented', 'Managed', 'Created', 'Optimized', 'Increased', 'Reduced', 'Achieved', 'Delivered', 'Streamlined', 'Collaborated'];
    
    // Generate bullet improvements based on experience
    const bulletRewrites = [];
    if (snapshot.experience && snapshot.experience.length > 0) {
      const firstExp = snapshot.experience[0];
      if (firstExp.bullets && firstExp.bullets.length > 0) {
        const weakBullet = firstExp.bullets.find(b => weakVerbs.some(v => b.toLowerCase().includes(v)));
        if (weakBullet) {
          const strongVerb = strongVerbs[Math.floor(Math.random() * strongVerbs.length)];
          bulletRewrites.push({
            old: weakBullet,
            new: `${strongVerb} ${weakBullet.replace(/^(worked|helped|did|was responsible|assisted|participated|involved in|dealt with)/i, '').trim()}, resulting in [quantifiable impact]`
          });
        }
      }
    }
    
    // Add generic bullet improvements if none found
    if (bulletRewrites.length === 0) {
      bulletRewrites.push(
        {
          old: "Worked on various projects",
          new: "Led 3 cross-functional projects, delivering solutions 2 weeks ahead of schedule and reducing costs by 15%"
        },
        {
          old: "Helped improve processes",
          new: "Streamlined workflow processes, increasing team efficiency by 25% and saving 10 hours per week"
        }
      );
    }
    
    // Role-specific tips based on skills and experience
    const roleSpecificTips = [];
    const skills = `${snapshot.skills?.technical?.join(' ')} ${snapshot.skills?.soft?.join(' ')} ${snapshot.skills?.tools?.join(' ')}`.toLowerCase() || '';
    
    if (skills.includes('javascript') || skills.includes('react') || skills.includes('node')) {
      roleSpecificTips.push('Highlight specific frameworks and libraries you\'ve mastered');
      roleSpecificTips.push('Include GitHub portfolio link with your best projects');
      roleSpecificTips.push('Mention modern development practices like testing, CI/CD, or agile');
    } else if (skills.includes('python') || skills.includes('data') || skills.includes('sql')) {
      roleSpecificTips.push('Quantify data impacts: dataset sizes, processing improvements, accuracy gains');
      roleSpecificTips.push('Mention specific tools: pandas, NumPy, scikit-learn, Tableau, etc.');
      roleSpecificTips.push('Include links to data analysis portfolios or Kaggle profiles');
    } else if (skills.includes('marketing') || skills.includes('sales')) {
      roleSpecificTips.push('Include ROI metrics, conversion rates, and campaign performance');
      roleSpecificTips.push('Highlight multi-channel marketing experience');
      roleSpecificTips.push('Mention CRM tools and analytics platforms you\'ve used');
    } else {
      roleSpecificTips.push('Add quantifiable achievements with specific metrics');
      roleSpecificTips.push('Tailor your summary to match the target role requirements');
      roleSpecificTips.push('Include relevant certifications or continuing education');
    }
    
    // Add missing keyword tips
    if (missingKeywords.length > 0) {
      roleSpecificTips.push(`Incorporate these job-relevant keywords: ${missingKeywords.slice(0, 5).join(', ')}`);
    }
    
    // Generate headline suggestions
    const name = snapshot.name || 'Professional';
    const primarySkill = snapshot.skills?.technical?.[0] || snapshot.skills?.soft?.[0] || 'Professional';
    const yearsExp = snapshot.experience?.length ? `${snapshot.experience.length}+ years` : 'Experienced';
    
    const headlineSuggestions = [
      `${yearsExp} ${primarySkill} | Driving Results Through Innovation & Excellence`,
      `${name} - ${primarySkill} Specialist | Transforming Ideas into Impact`,
      `Results-Driven ${primarySkill} | ${yearsExp} of Delivering Measurable Outcomes`,
    ];
    
    // Calculate match score
    const matchScore = jobDescription 
      ? Math.max(0, Math.min(100, 100 - (missingKeywords.length * 5) - (foundWeakVerbs.length * 10)))
      : (analysis.quality_score || analysis.ats_score || 75);
    
    // Generate summary
    const summary = `Your resume shows ${matchScore >= 70 ? 'strong' : matchScore >= 50 ? 'good' : 'developing'} alignment with the target role. ${
      missingKeywords.length > 0 ? `Key improvement areas: incorporate ${missingKeywords.length} missing keywords and strengthen ${foundWeakVerbs.length} weak action verbs.` : 'Focus on quantifying achievements and adding specific metrics.'
    } ${
      analysis.strengths?.length ? `Your strengths include ${analysis.strengths.slice(0, 2).join(' and ')}.` : ''
    }`;
    
    return {
      summary,
      bullet_rewrites: bulletRewrites.slice(0, 3),
      role_specific_tips: roleSpecificTips.slice(0, 5),
      headline_suggestions: headlineSuggestions
    };
  } catch (error) {
    // Fallback coaching if rule-based system fails
    return {
      summary: "Resume analysis completed using rule-based coaching system. Focus on adding quantifiable achievements and strong action verbs.",
      bullet_rewrites: [
        {
          old: "Worked on projects",
          new: "Led 3 high-impact projects, delivering results 20% ahead of schedule"
        }
      ],
      role_specific_tips: [
        "Start bullet points with strong action verbs (Led, Developed, Implemented)",
        "Add specific metrics and quantifiable achievements",
        "Tailor your summary to match job requirements",
        "Include relevant technical skills and certifications",
        "Keep resume to 1-2 pages with clear, scannable formatting"
      ],
      headline_suggestions: [
        "Results-Driven Professional | Delivering Excellence Through Innovation",
        "Experienced Specialist | Transforming Challenges into Opportunities",
        "Goal-Oriented Leader | Proven Track Record of Success"
      ]
    };
  }
}

export async function generateCareerPlan(snapshot: ResumeSnapshot, analysis: AnalysisResult, coaching: CoachingSuggestions, targetRole?: string): Promise<CareerPlan> {
  // Rule-based career plan generation - completely free, no external APIs needed
  try {
    const skills = `${snapshot.skills?.technical?.join(' ')} ${snapshot.skills?.soft?.join(' ')} ${snapshot.skills?.tools?.join(' ')}`.toLowerCase();
    const experience = snapshot.experience || [];
    const currentLevel = experience.length;
    
    // Determine target role based on skills and experience
    let role = targetRole || analysis.inferred_roles?.[0] || "Professional";
    if (skills.includes('javascript') || skills.includes('react') || skills.includes('node')) {
      role = role.includes('dev') ? role : "Full-Stack Developer";
    } else if (skills.includes('python') || skills.includes('data') || skills.includes('sql')) {
      role = role.includes('data') ? role : "Data Analyst";
    } else if (skills.includes('marketing') || skills.includes('sales')) {
      role = role.includes('marketing') ? role : "Marketing Manager";
    }
    
    // Assess fit based on analysis score
    const score = analysis.quality_score || analysis.ats_score || 75;
    const fit = score >= 80 ? "excellent" : score >= 60 ? "good" : "developing";
    
    // Generate skill roadmap based on missing skills and analysis
    const skillRoadmap = [];
    if (analysis.missing_keywords && analysis.missing_keywords.length > 0) {
      analysis.missing_keywords.slice(0, 3).forEach(skill => {
        skillRoadmap.push({
          skill: skill.charAt(0).toUpperCase() + skill.slice(1),
          current: 0.3,
          target: 0.8,
          actions: [
            `Complete online course in ${skill}`,
            `Practice ${skill} through hands-on projects`,
            `Add ${skill} experience to resume`
          ]
        });
      });
    }
    
    // Add leadership and communication skills
    skillRoadmap.push({
      skill: "Leadership",
      current: currentLevel * 0.2,
      target: Math.min(1.0, currentLevel * 0.2 + 0.4),
      actions: [
        "Take on team lead responsibilities",
        "Mentor junior colleagues",
        "Lead cross-functional projects"
      ]
    });
    
    // Generate timeline based on career level
    const timeline = {
      days_0_30: [
        "Update resume with coaching suggestions",
        "Optimize LinkedIn profile with new keywords",
        "Set up job search tracking system",
        "Apply to 10-15 relevant positions",
        "Start networking with industry professionals"
      ],
      days_31_60: [
        "Complete relevant online certification",
        "Build portfolio project showcasing key skills",
        "Attend 2-3 industry networking events",
        "Conduct informational interviews",
        "Prepare for technical/behavioral interviews"
      ],
      days_61_90: [
        "Launch personal website/portfolio",
        "Negotiate job offers and compensation",
        "Plan 90-day onboarding strategy",
        "Set up mentorship relationships",
        "Establish long-term career goals"
      ]
    };
    
    // Project suggestions based on role
    const projects = [];
    if (skills.includes('javascript') || skills.includes('react')) {
      projects.push({
        title: "Full-Stack Web Application",
        why: "Demonstrates end-to-end development skills",
        deliverable: "Deploy live app with authentication, database, and responsive design"
      });
    } else if (skills.includes('python') || skills.includes('data')) {
      projects.push({
        title: "Data Analysis Dashboard",
        why: "Shows data visualization and analytical skills",
        deliverable: "Interactive dashboard with insights and recommendations"
      });
    } else if (skills.includes('marketing')) {
      projects.push({
        title: "Marketing Campaign Analysis",
        why: "Demonstrates strategic thinking and ROI measurement",
        deliverable: "Case study with metrics and optimization recommendations"
      });
    }
    
    // Generic project if none match
    if (projects.length === 0) {
      projects.push({
        title: "Professional Portfolio Website",
        why: "Establishes online presence and showcases achievements",
        deliverable: "Modern, responsive website highlighting your expertise"
      });
    }
    
    // Portfolio items based on role
    const portfolio = [
      "Updated professional resume with quantified achievements",
      "LinkedIn profile optimized for target role",
      "Portfolio website showcasing projects and skills"
    ];
    
    if (skills.includes('tech') || skills.includes('javascript') || skills.includes('python')) {
      portfolio.push("GitHub repository with clean, documented code");
      portfolio.push("Technical blog posts demonstrating expertise");
    }
    
    // Networking strategy
    const networking = {
      targets: [
        "Industry professionals in target companies",
        "Alumni from your educational background",
        "Current employees in similar roles",
        "Recruiters specializing in your field"
      ],
      scripts: [
        "Hi [Name], I'm exploring opportunities in [field] and would love to learn from your experience. Could we schedule a brief 15-minute call?",
        "Hello [Name], I saw your post about [topic] and found it insightful. I'm transitioning into [role] - would you be open to sharing any advice?"
      ],
      cadence: "Reach out to 3-5 new contacts per week, follow up bi-weekly"
    };
    
    // Weekly routine for job search
    const weeklyRoutine = [
      "Monday: Research companies and apply to 3-5 positions",
      "Tuesday: Work on portfolio project for 2-3 hours",
      "Wednesday: Network outreach and LinkedIn engagement",
      "Thursday: Skill development through courses or tutorials",
      "Friday: Interview preparation and follow-ups",
      "Weekend: Industry reading and personal branding"
    ];
    
    // KPI targets based on career level
    const kpiTargets = [
      { metric: "Applications Sent", target: currentLevel > 3 ? 8 : 12, unit: "per week" },
      { metric: "Networking Contacts", target: 5, unit: "per week" },
      { metric: "Interview Rate", target: 15, unit: "percentage" },
      { metric: "Response Rate", target: 25, unit: "percentage" }
    ];
    
    // Resources based on skills and role
    const resources: { [key: string]: string[] } = {
      courses: [],
      books: [
        "What Color Is Your Parachute? by Richard N. Bolles",
        "The 2-Hour Job Search by Steve Dalton"
      ],
      tools: [
        "LinkedIn for professional networking",
        "Indeed/Glassdoor for job searching",
        "Trello/Notion for organizing job search"
      ]
    };
    
    if (skills.includes('javascript') || skills.includes('react')) {
      resources.courses.push("Advanced React Development", "Full-Stack JavaScript");
      resources.books.push("You Don't Know JS by Kyle Simpson");
    } else if (skills.includes('python') || skills.includes('data')) {
      resources.courses.push("Data Science with Python", "Machine Learning Fundamentals");
      resources.books.push("Python for Data Analysis by Wes McKinney");
    } else if (skills.includes('marketing')) {
      resources.courses.push("Digital Marketing Certification", "Google Analytics");
      resources.books.push("Building a StoryBrand by Donald Miller");
    } else {
      resources.courses.push("Project Management Fundamentals", "Communication Skills");
    }
    
    return {
      target_role: role,
      fit_summary: `You have ${fit} fit for ${role} positions. ${
        score >= 80 ? 'Your profile is strong and interview-ready.' : 
        score >= 60 ? 'With some improvements, you\'ll be competitive.' : 
        'Focus on strengthening key skills and experience.'
      } The 90-day plan will help you ${score >= 60 ? 'optimize your search' : 'build missing competencies'} and land your target role.`,
      timeline,
      skill_roadmap: skillRoadmap.slice(0, 4),
      projects: projects.slice(0, 2),
      portfolio,
      networking,
      weekly_routine: weeklyRoutine,
      kpi_targets: kpiTargets,
      resources
    };
  } catch (error) {
    // Fallback career plan
    return {
      target_role: targetRole || "Professional",
      fit_summary: "Career plan generated using rule-based system. Focus on strengthening your profile and networking strategically.",
      timeline: {
        days_0_30: [
          "Update resume with action verbs and metrics",
          "Optimize LinkedIn profile",
          "Apply to 10+ relevant positions",
          "Start networking outreach"
        ],
        days_31_60: [
          "Complete relevant certification",
          "Build portfolio project",
          "Attend networking events",
          "Practice interview skills"
        ],
        days_61_90: [
          "Launch personal website",
          "Negotiate job offers",
          "Plan 90-day onboarding",
          "Set long-term career goals"
        ]
      },
      skill_roadmap: [
        {
          skill: "Communication",
          current: 0.6,
          target: 0.9,
          actions: ["Join public speaking group", "Practice presentation skills"]
        }
      ],
      projects: [
        {
          title: "Professional Portfolio",
          why: "Showcases your expertise and achievements",
          deliverable: "Modern website highlighting your best work"
        }
      ],
      portfolio: [
        "Updated resume with quantified achievements",
        "LinkedIn profile optimized for target role",
        "Portfolio website or professional profiles"
      ],
      networking: {
        targets: ["Industry professionals", "Alumni networks", "Company employees"],
        scripts: ["Brief introduction requesting informational interview"],
        cadence: "3-5 new contacts per week"
      },
      weekly_routine: [
        "Apply to 5+ positions",
        "Network with 3+ professionals",
        "Work on portfolio project",
        "Develop relevant skills"
      ],
      kpi_targets: [
        { metric: "Applications Sent", target: 10, unit: "per week" },
        { metric: "Networking Contacts", target: 5, unit: "per week" }
      ],
      resources: {
        courses: ["Industry-relevant certification"],
        books: ["What Color Is Your Parachute?"],
        tools: ["LinkedIn", "Job search platforms"]
      }
    };
  }
}

export function getRoleTemplate(roleKey: string): string | undefined {
  return ROLE_TEMPLATES[roleKey];
}