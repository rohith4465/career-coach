import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';

// Session storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table.
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Resume management tables
export const resumeTable = pgTable("resumes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fileName: text("file_name"),
  fileHash: text("file_hash"),
  snapshot: jsonb("snapshot"),
  mode: varchar("mode").default("quality"),
  jobDescription: text("job_description"),
  analysis: jsonb("analysis"),
  coaching: jsonb("coaching"),
  careerPlan: jsonb("career_plan"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const sessionTable = pgTable("sessions_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  requestId: varchar("request_id"),
  resumeId: varchar("resume_id").references(() => resumeTable.id),
  status: varchar("status"),
  ephemeral: jsonb("ephemeral"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type Resume = typeof resumeTable.$inferSelect;
export type InsertResume = typeof resumeTable.$inferInsert;
export type Session = typeof sessionTable.$inferSelect;
export type InsertSession = typeof sessionTable.$inferInsert;

// Core resume data types
export interface ResumeSnapshot {
  basic_info: {
    name: string;
    email: string;
    phone?: string;
    location?: string;
    linkedin?: string;
    github?: string;
    website?: string;
  };
  skills: {
    technical?: string[];
    soft?: string[];
    languages?: string[];
    certifications?: string[];
  };
  experience: Array<{
    title: string;
    company: string;
    location?: string;
    duration: string;
    description: string[];
    technologies?: string[];
  }>;
  education: Array<{
    degree: string;
    institution: string;
    graduation_date?: string;
    gpa?: string;
    relevant_coursework?: string[];
  }>;
  projects?: Array<{
    title: string;
    description: string;
    technologies: string[];
    links?: string[];
  }>;
}

export interface AnalysisResult {
  overall_score: number;
  ats_score?: number;
  match_percentage?: number;
  missing_keywords?: string[];
  red_flags?: string[];
  strengths?: string[];
  recommendations?: string[];
  keyword_density?: number;
  section_scores?: {
    experience: number;
    skills: number;
    education: number;
    projects: number;
  };
}

export interface CoachingSuggestions {
  overall_feedback: string;
  bullet_improvements: Array<{
    original: string;
    improved: string;
    reasoning: string;
  }>;
  skill_recommendations: string[];
  experience_recommendations: string[];
  format_suggestions: string[];
  priority_actions: string[];
}

export interface CareerPlan {
  summary: string;
  current_assessment: {
    strengths: string[];
    gaps: string[];
    market_position: string;
  };
  three_month_plan: {
    immediate_actions: string[];
    skill_development: string[];
    networking: string[];
    applications: string[];
  };
  six_month_goals: string[];
  learning_resources: Array<{
    category: string;
    resources: string[];
  }>;
}