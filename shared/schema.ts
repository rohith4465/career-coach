import { sql } from "drizzle-orm";
import { pgTable, text, varchar, json, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Resume data structures
export const resumeSnapshotSchema = z.object({
  name: z.string(),
  email: z.string().email(),
  phone: z.string().optional(),
  links: z.array(z.string()),
  education: z.array(z.object({
    degree: z.string(),
    institute: z.string(),
    years: z.string()
  })),
  experience: z.array(z.object({
    role: z.string(),
    org: z.string(),
    duration: z.string(),
    bullets: z.array(z.string())
  })),
  skills: z.object({
    technical: z.array(z.string()),
    soft: z.array(z.string()),
    tools: z.array(z.string())
  }),
  warnings: z.array(z.string())
});

export const analysisResultSchema = z.object({
  ats_score: z.number().min(0).max(100).optional(),
  quality_score: z.number().min(0).max(100).optional(),
  strengths: z.array(z.string()),
  missing_keywords: z.array(z.string()),
  red_flags: z.array(z.string()),
  skill_match: z.array(z.object({
    skill: z.string(),
    resume: z.number().min(0).max(1),
    jd: z.number().min(0).max(1)
  })),
  weak_verbs: z.array(z.string()),
  metric_opportunities: z.array(z.string()),
  inferred_roles: z.array(z.string()).optional()
});

export const coachingSuggestionsSchema = z.object({
  summary: z.string(),
  bullet_rewrites: z.array(z.object({
    old: z.string(),
    new: z.string()
  })),
  role_specific_tips: z.array(z.string()),
  headline_suggestions: z.array(z.string())
});

// Login history tracking
export const loginHistorySchema = z.object({
  id: z.string(),
  userId: z.string(),
  timestamp: z.string(),
  ipAddress: z.string().optional(),
  userAgent: z.string().optional(),
  location: z.string().optional(),
  sessionDuration: z.number().optional()
});

// Resume checklist for downloads
export const resumeChecklistSchema = z.object({
  id: z.string(),
  userId: z.string(),
  courseId: z.string(),
  courseName: z.string(),
  checklistItems: z.array(z.object({
    id: z.string(),
    title: z.string(),
    description: z.string(),
    completed: z.boolean(),
    priority: z.enum(['high', 'medium', 'low'])
  })),
  downloadedAt: z.string().optional(),
  completedAt: z.string().optional()
});

// Motivational quotes
export const motivationalQuoteSchema = z.object({
  id: z.string(),
  quote: z.string(),
  author: z.string(),
  category: z.enum(['motivation', 'career', 'learning', 'success', 'perseverance']),
  tags: z.array(z.string())
});

// Market insights
export const marketInsightSchema = z.object({
  id: z.string(),
  role: z.string(),
  marketSafety: z.enum(['safe', 'moderate', 'risky']),
  entryTiming: z.enum(['excellent', 'good', 'fair', 'poor']),
  insights: z.array(z.string()),
  demandScore: z.number().min(0).max(100),
  salaryTrend: z.enum(['rising', 'stable', 'declining']),
  skillsInDemand: z.array(z.string()),
  lastUpdated: z.string()
});

export const careerPlanSchema = z.object({
  target_role: z.string(),
  fit_summary: z.string(),
  timeline: z.object({
    days_0_30: z.array(z.string()),
    days_31_60: z.array(z.string()),
    days_61_90: z.array(z.string())
  }),
  skill_roadmap: z.array(z.object({
    skill: z.string(),
    current: z.number().min(0).max(1),
    target: z.number().min(0).max(1),
    actions: z.array(z.string())
  })),
  projects: z.array(z.object({
    title: z.string(),
    why: z.string(),
    deliverable: z.string()
  })),
  actionSteps: z.array(z.object({
    step: z.number(),
    title: z.string(),
    description: z.string(),
    timeframe: z.string(),
    priority: z.enum(['high', 'medium', 'low'])
  })).optional(),
  portfolio: z.array(z.string()),
  networking: z.object({
    targets: z.array(z.string()),
    scripts: z.array(z.string()),
    cadence: z.string()
  }),
  weekly_routine: z.array(z.string()),
  kpi_targets: z.array(z.object({
    metric: z.string(),
    target: z.number(),
    unit: z.string()
  })),
  resources: z.record(z.array(z.string()))
});

// Database tables for optional persistence
export const resumes = pgTable("resumes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fileName: text("file_name").notNull(),
  fileHash: text("file_hash").notNull().unique(),
  snapshot: json("snapshot").$type<z.infer<typeof resumeSnapshotSchema>>(),
  analysis: json("analysis").$type<z.infer<typeof analysisResultSchema>>(),
  coaching: json("coaching").$type<z.infer<typeof coachingSuggestionsSchema>>(),
  careerPlan: json("career_plan").$type<z.infer<typeof careerPlanSchema>>(),
  jobDescription: text("job_description"),
  mode: text("mode").notNull(), // "ats" or "quality"
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow()
});

export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  resumeId: varchar("resume_id").references(() => resumes.id),
  requestId: text("request_id").notNull(),
  status: text("status").notNull(), // "parsing", "analyzing", "coaching", "planning", "complete"
  ephemeral: boolean("ephemeral").default(true),
  createdAt: timestamp("created_at").defaultNow()
});

// Request/Response schemas
export const parseRequestSchema = z.object({
  file: z.any(), // File will be handled by multer
  requestId: z.string()
});

export const analyzeRequestSchema = z.object({
  resumeId: z.string(),
  jobDescription: z.string().optional(),
  role: z.string().optional(),
  requestId: z.string()
});

export const coachRequestSchema = z.object({
  resumeId: z.string(),
  requestId: z.string()
});

export const careerPlanRequestSchema = z.object({
  resumeId: z.string(),
  requestId: z.string()
});

export const exportRequestSchema = z.object({
  resumeId: z.string(),
  requestId: z.string()
});

export const updateSnapshotRequestSchema = z.object({
  resumeId: z.string(),
  snapshot: resumeSnapshotSchema,
  requestId: z.string()
});

// Insert schemas
export const insertResumeSchema = createInsertSchema(resumes).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true
});

// Learning Plan Schema
export const learningPlans = pgTable("learning_plans", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  resumeId: varchar("resume_id").notNull().references(() => resumes.id),
  title: text("title").notNull(),
  description: text("description"),
  targetRole: text("target_role"),
  skillLevel: text("skill_level").notNull(), // beginner, intermediate, advanced
  estimatedDuration: text("estimated_duration"), // e.g., "4 weeks", "3 months"
  plan: json("plan").notNull(), // Structured learning plan
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const learningProgress = pgTable("learning_progress", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  planId: varchar("plan_id").notNull().references(() => learningPlans.id, { onDelete: "cascade" }),
  moduleTitle: text("module_title").notNull(),
  isCompleted: boolean("is_completed").default(false),
  completedAt: timestamp("completed_at"),
  notes: text("notes"),
  rating: integer("rating"), // 1-5 rating
  timeSpent: integer("time_spent"), // in minutes
  createdAt: timestamp("created_at").defaultNow(),
});

// Learning Plan Request Schema
export const learningPlanRequestSchema = z.object({
  resumeId: z.string(),
  targetRole: z.string().optional(),
  skillLevel: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
  learningStyle: z.array(z.string()).optional(),
  timeCommitment: z.string().optional(), // e.g., "10 hours/week"
  requestId: z.string()
});

// Learning Plan Types for Frontend
export interface LearningResource {
  type: 'video' | 'article' | 'course' | 'book' | 'practice' | 'project';
  title: string;
  url: string;
  platform: string; // YouTube, Coursera, Udemy, etc.
  duration?: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  isFree: boolean;
  rating?: number;
  description?: string;
}

export interface LearningModule {
  id: string;
  title: string;
  description: string;
  order: number;
  estimatedTime: string;
  skills: string[];
  resources: LearningResource[];
  assessments: {
    type: 'quiz' | 'project' | 'assignment' | 'certification';
    title: string;
    description: string;
    estimatedTime: string;
    skills: string[];
  }[];
  isCompleted: boolean;
}

export interface PersonalizedLearningPlan {
  id: string;
  title: string;
  description: string;
  targetRole: string;
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  estimatedDuration: string;
  modules: LearningModule[];
  skillGaps: string[];
  learningStyle: string[];
  prerequisites: string[];
  totalResources: number;
  freeResourcesCount: number;
  createdAt: Date;
}

// Types
export type ResumeSnapshot = z.infer<typeof resumeSnapshotSchema>;
export type AnalysisResult = z.infer<typeof analysisResultSchema>;
export type CoachingSuggestions = z.infer<typeof coachingSuggestionsSchema>;
export type CareerPlan = z.infer<typeof careerPlanSchema>;
export type Resume = typeof resumes.$inferSelect;
export type InsertResume = z.infer<typeof insertResumeSchema>;
export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type LearningPlan = typeof learningPlans.$inferSelect;
export type InsertLearningPlan = typeof learningPlans.$inferInsert;

// Role templates for fallback
export const ROLE_TEMPLATES: Record<string, string> = {
  "data-analyst": "Seeking a data analyst with strong SQL, Python, and visualization skills. Experience with statistical analysis, dashboard creation, and business intelligence tools required. Must demonstrate ability to translate complex data into actionable insights.",
  "full-stack-dev": "Looking for a full-stack developer proficient in modern web technologies including React, Node.js, and cloud platforms. Experience with microservices, CI/CD, and agile development methodologies preferred.",
  "lawyer": "Seeking an experienced attorney with strong research, writing, and analytical skills. Must demonstrate expertise in case management, client relations, and legal documentation. Court appearance experience preferred.",
  "marketing-manager": "Marketing manager role requiring digital marketing expertise, campaign management, and analytics skills. Experience with SEO/SEM, social media marketing, and marketing automation platforms essential.",
  "product-manager": "Product manager position requiring strategic thinking, user research, and cross-functional collaboration skills. Experience with product roadmaps, agile methodologies, and data-driven decision making required."
};
