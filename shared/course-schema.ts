import { sql } from 'drizzle-orm';
import {
  pgTable,
  varchar,
  text,
  timestamp,
  jsonb,
  integer,
  boolean,
  uuid,
  index
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Enhanced user table for authentication
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Sessions table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Career plans with course integration
export const careerPlans = pgTable("career_plans", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  resumeId: varchar("resume_id").notNull(),
  targetRole: varchar("target_role").notNull(),
  planData: jsonb("plan_data").notNull(), // Structured plan with courses, timelines, etc.
  status: varchar("status").default("active"), // active, completed, archived
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_career_plans_user").on(table.userId),
  index("idx_career_plans_resume").on(table.resumeId)
]);

// Course progress tracking
export const courseProgress = pgTable("course_progress", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  careerPlanId: uuid("career_plan_id").references(() => careerPlans.id),
  courseId: varchar("course_id").notNull(), // YouTube video ID or Coursera course ID
  courseType: varchar("course_type").notNull(), // youtube, coursera, udemy, etc.
  title: text("title").notNull(),
  url: text("url").notNull(),
  completed: boolean("completed").default(false),
  completedAt: timestamp("completed_at"),
  progressPercent: integer("progress_percent").default(0),
  timeSpent: integer("time_spent").default(0), // in minutes
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_course_progress_user").on(table.userId),
  index("idx_course_progress_plan").on(table.careerPlanId)
]);

// Learning path checklists
export const learningChecklists = pgTable("learning_checklists", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  careerPlanId: uuid("career_plan_id").references(() => careerPlans.id),
  type: varchar("type").notNull(), // daily, weekly, monthly, yearly
  title: text("title").notNull(),
  description: text("description"),
  completed: boolean("completed").default(false),
  completedAt: timestamp("completed_at"),
  dueDate: timestamp("due_date"),
  priority: varchar("priority").default("medium"), // high, medium, low
  category: varchar("category"), // skill-building, networking, portfolio, job-search
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_checklist_user").on(table.userId),
  index("idx_checklist_plan").on(table.careerPlanId),
  index("idx_checklist_type").on(table.type)
]);

// Plan history for tracking changes
export const planHistory = pgTable("plan_history", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  careerPlanId: uuid("career_plan_id").references(() => careerPlans.id),
  resumeId: varchar("resume_id").notNull(),
  snapshotData: jsonb("snapshot_data").notNull(), // Full resume snapshot
  planData: jsonb("plan_data").notNull(), // Full plan data
  reason: varchar("reason"), // resume_updated, role_changed, manual_save
  createdAt: timestamp("created_at").defaultNow(),
}, (table) => [
  index("idx_plan_history_user").on(table.userId),
  index("idx_plan_history_plan").on(table.careerPlanId)
]);

// Resume builder templates and drafts
export const resumeBuilderDrafts = pgTable("resume_builder_drafts", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  name: varchar("name").notNull(),
  template: varchar("template").default("modern"), // modern, classic, creative, ats-friendly
  sections: jsonb("sections").notNull(), // Structured resume sections
  isDefault: boolean("is_default").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  index("idx_resume_drafts_user").on(table.userId)
]);

// Type definitions
export type User = typeof users.$inferSelect;
export type UpsertUser = typeof users.$inferInsert;

export type CareerPlan = typeof careerPlans.$inferSelect;
export type InsertCareerPlan = typeof careerPlans.$inferInsert;

export type CourseProgress = typeof courseProgress.$inferSelect;
export type InsertCourseProgress = typeof courseProgress.$inferInsert;

export type LearningChecklist = typeof learningChecklists.$inferSelect;
export type InsertLearningChecklist = typeof learningChecklists.$inferInsert;

export type PlanHistory = typeof planHistory.$inferSelect;
export type InsertPlanHistory = typeof planHistory.$inferInsert;

export type ResumeBuilderDraft = typeof resumeBuilderDrafts.$inferSelect;
export type InsertResumeBuilderDraft = typeof resumeBuilderDrafts.$inferInsert;

// Zod schemas
export const insertCareerPlanSchema = createInsertSchema(careerPlans);
export const insertCourseProgressSchema = createInsertSchema(courseProgress);
export const insertLearningChecklistSchema = createInsertSchema(learningChecklists);
export const insertPlanHistorySchema = createInsertSchema(planHistory);
export const insertResumeBuilderDraftSchema = createInsertSchema(resumeBuilderDrafts);

// Enhanced career plan structure
export const enhancedCareerPlanSchema = z.object({
  target_role: z.string(),
  readiness_score: z.number(),
  timeline: z.object({
    daily: z.array(z.object({
      task: z.string(),
      duration: z.string(),
      category: z.string()
    })),
    weekly: z.array(z.object({
      goal: z.string(),
      tasks: z.array(z.string()),
      timeline: z.string()
    })),
    monthly: z.array(z.object({
      milestone: z.string(),
      objectives: z.array(z.string()),
      deadline: z.string()
    })),
    yearly: z.array(z.object({
      goal: z.string(),
      quarters: z.array(z.string()),
      outcomes: z.array(z.string())
    }))
  }),
  courses: z.array(z.object({
    title: z.string(),
    provider: z.string(), // youtube, coursera, udemy, etc.
    url: z.string(),
    duration: z.string(),
    difficulty: z.string(),
    skills: z.array(z.string()),
    priority: z.string()
  })),
  skills_gap: z.array(z.string()),
  portfolio_projects: z.array(z.object({
    name: z.string(),
    description: z.string(),
    skills: z.array(z.string()),
    timeline: z.string()
  })),
  networking: z.array(z.object({
    platform: z.string(),
    action: z.string(),
    frequency: z.string()
  })),
  certifications: z.array(z.object({
    name: z.string(),
    provider: z.string(),
    timeline: z.string(),
    priority: z.string()
  }))
});

export type EnhancedCareerPlan = z.infer<typeof enhancedCareerPlanSchema>;

// Course search and integration
export const courseSearchSchema = z.object({
  query: z.string(),
  provider: z.string().optional(),
  level: z.string().optional(),
  duration: z.string().optional()
});

export type CourseSearchRequest = z.infer<typeof courseSearchSchema>;