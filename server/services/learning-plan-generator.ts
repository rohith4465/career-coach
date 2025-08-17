import { GoogleGenAI } from "@google/genai";
import type { ResumeSnapshot, PersonalizedLearningPlan, LearningModule, LearningResource } from "@shared/schema";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

interface LearningPlanRequest {
  resume: ResumeSnapshot;
  targetRole?: string;
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  learningStyle?: string[];
  timeCommitment?: string;
}

export async function generatePersonalizedLearningPlan(request: LearningPlanRequest): Promise<PersonalizedLearningPlan> {
  const { resume, targetRole, skillLevel, learningStyle, timeCommitment } = request;
  
  // Determine target role from resume or use provided one
  const role = targetRole || inferRoleFromResume(resume);
  
  // Generate comprehensive learning plan using AI
  const prompt = `Generate a comprehensive, personalized learning plan similar to Coursefy.ai approach for career advancement.

CONTEXT:
- Current Role: ${resume.experience?.[0]?.role || 'Professional'}
- Target Role: ${role}
- Skill Level: ${skillLevel}
- Current Skills: ${[...resume.skills.technical, ...resume.skills.tools].join(', ')}
- Time Commitment: ${timeCommitment || '10 hours/week'}
- Learning Style: ${learningStyle?.join(', ') || 'Visual, Interactive'}
- Education: ${resume.education.map(e => `${e.degree} from ${e.institute}`).join(', ')}

REQUIREMENTS:
1. Create 6-8 progressive learning modules
2. Each module should build on previous knowledge
3. Include mix of free and premium resources (prioritize free)
4. Focus on practical, hands-on learning
5. Include real-world projects and assessments
6. Consider current skill gaps for the target role

COURSEFY.AI PRINCIPLES:
- Personalized to user's current level and goals
- AI-generated content recommendations
- Custom curriculum around time and pace
- Skip the fluff, focus on what matters
- Simple structure with real progress tracking
- Interactive learning with videos, notes, quizzes

Return a detailed JSON structure with:
{
  "title": "Career Learning Plan Title",
  "description": "Brief description of the learning path",
  "estimatedDuration": "X weeks/months",
  "skillGaps": ["skill1", "skill2"],
  "prerequisites": ["prerequisite1", "prerequisite2"],
  "modules": [
    {
      "id": "module-1",
      "title": "Module Title",
      "description": "Module description",
      "order": 1,
      "estimatedTime": "2 weeks",
      "skills": ["skill1", "skill2"],
      "resources": [
        {
          "type": "video",
          "title": "Resource Title",
          "url": "https://youtube.com/...",
          "platform": "YouTube",
          "duration": "2 hours",
          "difficulty": "beginner",
          "isFree": true,
          "rating": 4.5,
          "description": "Resource description"
        }
      ],
      "assessments": [
        {
          "type": "project",
          "title": "Project Title",
          "description": "Project description",
          "estimatedTime": "1 week",
          "skills": ["skill1", "skill2"]
        }
      ]
    }
  ]
}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            title: { type: "string" },
            description: { type: "string" },
            estimatedDuration: { type: "string" },
            skillGaps: {
              type: "array",
              items: { type: "string" }
            },
            prerequisites: {
              type: "array",
              items: { type: "string" }
            },
            modules: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  title: { type: "string" },
                  description: { type: "string" },
                  order: { type: "number" },
                  estimatedTime: { type: "string" },
                  skills: {
                    type: "array",
                    items: { type: "string" }
                  },
                  resources: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: { type: "string" },
                        title: { type: "string" },
                        url: { type: "string" },
                        platform: { type: "string" },
                        duration: { type: "string" },
                        difficulty: { type: "string" },
                        isFree: { type: "boolean" },
                        rating: { type: "number" },
                        description: { type: "string" }
                      },
                      required: ["type", "title", "url", "platform", "difficulty", "isFree"]
                    }
                  },
                  assessments: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        type: { type: "string" },
                        title: { type: "string" },
                        description: { type: "string" },
                        estimatedTime: { type: "string" },
                        skills: {
                          type: "array",
                          items: { type: "string" }
                        }
                      },
                      required: ["type", "title", "description", "estimatedTime", "skills"]
                    }
                  }
                },
                required: ["id", "title", "description", "order", "estimatedTime", "skills", "resources", "assessments"]
              }
            }
          },
          required: ["title", "description", "estimatedDuration", "skillGaps", "prerequisites", "modules"]
        }
      },
      contents: prompt,
    });

    const planData = JSON.parse(response.text || "{}");
    
    // Enhance with additional data
    const modules: LearningModule[] = planData.modules.map((module: any) => ({
      ...module,
      isCompleted: false
    }));

    const learningPlan: PersonalizedLearningPlan = {
      id: crypto.randomUUID(),
      title: planData.title,
      description: planData.description,
      targetRole: role,
      skillLevel,
      estimatedDuration: planData.estimatedDuration,
      modules,
      skillGaps: planData.skillGaps || [],
      learningStyle: learningStyle || ['Visual', 'Interactive'],
      prerequisites: planData.prerequisites || [],
      totalResources: modules.reduce((acc, module) => acc + module.resources.length, 0),
      freeResourcesCount: modules.reduce((acc, module) => 
        acc + module.resources.filter(r => r.isFree).length, 0),
      createdAt: new Date()
    };

    console.log('✅ Generated personalized learning plan:', {
      title: learningPlan.title,
      modules: learningPlan.modules.length,
      totalResources: learningPlan.totalResources,
      freeResources: learningPlan.freeResourcesCount,
      estimatedDuration: learningPlan.estimatedDuration
    });

    return learningPlan;

  } catch (error) {
    console.error('Learning plan generation failed:', error);
    
    // Fallback to template-based plan
    return generateFallbackLearningPlan(role, skillLevel, resume);
  }
}

function inferRoleFromResume(resume: ResumeSnapshot): string {
  // Analyze resume to infer target role
  const currentRole = resume.experience?.[0]?.role || '';
  const skills = [...resume.skills.technical, ...resume.skills.tools];
  const education = resume.education?.[0]?.degree || '';

  // Simple role inference logic
  if (skills.some(s => s.toLowerCase().includes('react') || s.toLowerCase().includes('javascript'))) {
    return 'Full Stack Developer';
  } else if (skills.some(s => s.toLowerCase().includes('data') || s.toLowerCase().includes('python'))) {
    return 'Data Analyst';
  } else if (education.toLowerCase().includes('construction') || skills.some(s => s.toLowerCase().includes('autocad'))) {
    return 'Construction Engineer';
  } else if (currentRole.toLowerCase().includes('engineer')) {
    return 'Senior Software Engineer';
  }
  
  return currentRole || 'Software Developer';
}

function generateFallbackLearningPlan(role: string, skillLevel: string, resume: ResumeSnapshot): PersonalizedLearningPlan {
  // Template-based fallback learning plan
  const modules: LearningModule[] = [
    {
      id: 'module-1',
      title: 'Fundamentals & Foundation',
      description: 'Build strong foundation skills for your target role',
      order: 1,
      estimatedTime: '2-3 weeks',
      skills: ['Problem Solving', 'Communication', 'Time Management'],
      resources: [
        {
          type: 'video',
          title: 'Professional Skills Development',
          url: 'https://youtube.com/watch?v=example',
          platform: 'YouTube',
          duration: '3 hours',
          difficulty: skillLevel as any,
          isFree: true,
          rating: 4.5,
          description: 'Essential professional skills for career growth'
        }
      ],
      assessments: [
        {
          type: 'project',
          title: 'Skills Assessment',
          description: 'Complete a self-assessment of your current skills',
          estimatedTime: '1 week',
          skills: ['Self Assessment', 'Goal Setting']
        }
      ],
      isCompleted: false
    },
    {
      id: 'module-2',
      title: 'Technical Skills Development',
      description: 'Advance your technical capabilities',
      order: 2,
      estimatedTime: '4-6 weeks',
      skills: ['Technical Skills', 'Industry Tools'],
      resources: [
        {
          type: 'course',
          title: 'Industry-Specific Training',
          url: 'https://coursera.org/example',
          platform: 'Coursera',
          duration: '30 hours',
          difficulty: skillLevel as any,
          isFree: false,
          rating: 4.7,
          description: 'Comprehensive technical training for your field'
        }
      ],
      assessments: [
        {
          type: 'certification',
          title: 'Technical Certification',
          description: 'Obtain relevant industry certification',
          estimatedTime: '2 weeks',
          skills: ['Certification', 'Technical Expertise']
        }
      ],
      isCompleted: false
    }
  ];

  return {
    id: crypto.randomUUID(),
    title: `${role} Career Development Plan`,
    description: `Comprehensive learning path to advance your career as a ${role}`,
    targetRole: role,
    skillLevel: skillLevel as any,
    estimatedDuration: '8-12 weeks',
    modules,
    skillGaps: ['Leadership', 'Advanced Technical Skills'],
    learningStyle: ['Visual', 'Hands-on'],
    prerequisites: ['Basic understanding of your current role'],
    totalResources: modules.reduce((acc, module) => acc + module.resources.length, 0),
    freeResourcesCount: modules.reduce((acc, module) => 
      acc + module.resources.filter(r => r.isFree).length, 0),
    createdAt: new Date()
  };
}

// Enhanced resource discovery using AI
export async function findLearningResources(skills: string[], difficulty: string, isFreeOnly: boolean = false): Promise<LearningResource[]> {
  const prompt = `Find the best learning resources for these skills: ${skills.join(', ')}

Requirements:
- Difficulty level: ${difficulty}
- Include mix of YouTube videos, online courses, articles, and books
- ${isFreeOnly ? 'Only free resources' : 'Mix of free and premium resources'}
- Focus on high-quality, well-rated content
- Include practical, hands-on resources

Return JSON array of resources with exact structure:
[{
  "type": "video|course|article|book",
  "title": "Resource Title",
  "url": "https://...",
  "platform": "YouTube|Coursera|Udemy|Medium|etc",
  "duration": "X hours/minutes",
  "difficulty": "${difficulty}",
  "isFree": true/false,
  "rating": 4.5,
  "description": "Brief description"
}]`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: { responseMimeType: "application/json" },
      contents: prompt,
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error('Resource discovery failed:', error);
    return [];
  }
}