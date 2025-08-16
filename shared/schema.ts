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

// Types
export type ResumeSnapshot = z.infer<typeof resumeSnapshotSchema>;
export type AnalysisResult = z.infer<typeof analysisResultSchema>;
export type CoachingSuggestions = z.infer<typeof coachingSuggestionsSchema>;
export type CareerPlan = z.infer<typeof careerPlanSchema>;
export type Resume = typeof resumes.$inferSelect;
export type InsertResume = z.infer<typeof insertResumeSchema>;
export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;

// Role templates for fallback
export const ROLE_TEMPLATES: Record<string, string> = {
  "data-analyst": "Seeking a data analyst with strong SQL, Python, and visualization skills. Experience with statistical analysis, dashboard creation, and business intelligence tools required. Must demonstrate ability to translate complex data into actionable insights.",
  "full-stack-dev": "Looking for a full-stack developer proficient in modern web technologies including React, Node.js, and cloud platforms. Experience with microservices, CI/CD, and agile development methodologies preferred.",
  "lawyer": "Seeking an experienced attorney with strong research, writing, and analytical skills. Must demonstrate expertise in case management, client relations, and legal documentation. Court appearance experience preferred.",
  "marketing-manager": "Marketing manager role requiring digital marketing expertise, campaign management, and analytics skills. Experience with SEO/SEM, social media marketing, and marketing automation platforms essential.",
  "product-manager": "Product manager position requiring strategic thinking, user research, and cross-functional collaboration skills. Experience with product roadmaps, agile methodologies, and data-driven decision making required."
};
