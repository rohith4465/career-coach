import { type Resume, type InsertResume, type Session, type InsertSession, type ResumeSnapshot, type AnalysisResult, type CoachingSuggestions, type CareerPlan } from "@shared/schema";
import type { 
  User, 
  UpsertUser, 
  CareerPlan as EnhancedCareerPlan, 
  InsertCareerPlan,
  CourseProgress,
  InsertCourseProgress,
  LearningChecklist,
  InsertLearningChecklist,
  PlanHistory,
  InsertPlanHistory,
  ResumeBuilderDraft,
  InsertResumeBuilderDraft
} from "@shared/course-schema";
import { db } from "./db";
import { users, careerPlans, courseProgress, learningChecklists, planHistory, resumeBuilderDrafts } from "@shared/course-schema";
import { eq, and } from "drizzle-orm";
import { randomUUID } from "crypto";

export interface IStorage {
  // Resume operations
  createResume(resume: InsertResume): Promise<Resume>;
  getResume(id: string): Promise<Resume | undefined>;
  getResumeByHash(hash: string): Promise<Resume | undefined>;
  updateResumeSnapshot(id: string, snapshot: ResumeSnapshot): Promise<Resume>;
  updateResumeAnalysis(id: string, analysis: AnalysisResult): Promise<Resume>;
  updateResumeCoaching(id: string, coaching: CoachingSuggestions): Promise<Resume>;
  updateResumeCareerPlan(id: string, careerPlan: CareerPlan): Promise<Resume>;
  updateResume(id: string, data: Partial<Resume>): Promise<Resume>;
  
  // Session operations
  createSession(session: InsertSession): Promise<Session>;
  getSession(id: string): Promise<Session | undefined>;
  getSessionByRequestId(requestId: string): Promise<Session | undefined>;
  updateSessionStatus(id: string, status: string): Promise<Session>;
  
  // User operations (for authentication)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Enhanced career plan operations
  createCareerPlan(userId: string, plan: InsertCareerPlan): Promise<EnhancedCareerPlan>;
  getCareerPlan(id: string): Promise<EnhancedCareerPlan | undefined>;
  getUserCareerPlans(userId: string): Promise<EnhancedCareerPlan[]>;
  updateCareerPlan(id: string, plan: Partial<InsertCareerPlan>): Promise<EnhancedCareerPlan>;
  deleteCareerPlan(id: string): Promise<void>;
  
  // Course progress operations
  createCourseProgress(userId: string, progress: InsertCourseProgress): Promise<CourseProgress>;
  getCourseProgress(userId: string, courseId: string): Promise<CourseProgress | undefined>;
  updateCourseProgress(id: string, progress: Partial<InsertCourseProgress>): Promise<CourseProgress>;
  getUserCourseProgress(userId: string): Promise<CourseProgress[]>;
  
  // Learning checklist operations
  createLearningChecklist(userId: string, checklist: InsertLearningChecklist): Promise<LearningChecklist>;
  getUserChecklists(userId: string, type?: string): Promise<LearningChecklist[]>;
  updateChecklistItem(id: string, completed: boolean): Promise<LearningChecklist>;
  
  // Plan history operations
  savePlanHistory(userId: string, planId: string, snapshot: any, plan: any, reason: string): Promise<PlanHistory>;
  getPlanHistory(userId: string): Promise<PlanHistory[]>;
  
  // Resume builder operations
  createResumeDraft(userId: string, draft: InsertResumeBuilderDraft): Promise<ResumeBuilderDraft>;
  getUserResumeDrafts(userId: string): Promise<ResumeBuilderDraft[]>;
  updateResumeDraft(id: string, draft: Partial<InsertResumeBuilderDraft>): Promise<ResumeBuilderDraft>;
  deleteResumeDraft(id: string): Promise<void>;
  
  // Learning Plan operations
  saveLearningPlan(resumeId: string, learningPlan: any): Promise<void>;
  getLearningPlan(resumeId: string): Promise<any | null>;
  updateLearningProgress(progress: any): Promise<any>;
  
  // Cleanup operations (for ephemeral mode)
  cleanupExpiredSessions(): Promise<void>;
}

export class MemStorage implements IStorage {
  private resumes: Map<string, Resume>;
  private learningPlans: Map<string, any>; // resumeId -> learningPlan
  private learningProgress: Map<string, any[]>; // planId -> progress[]
  private sessions: Map<string, Session>;
  private users: Map<string, User>;
  private careerPlansMap: Map<string, EnhancedCareerPlan>;
  private courseProgressMap: Map<string, CourseProgress>;
  private checklistsMap: Map<string, LearningChecklist>;
  private planHistoryMap: Map<string, PlanHistory>;
  private resumeDraftsMap: Map<string, ResumeBuilderDraft>;

  constructor() {
    this.resumes = new Map();
    this.learningPlans = new Map();
    this.learningProgress = new Map();
    this.sessions = new Map();
    this.users = new Map();
    this.careerPlansMap = new Map();
    this.courseProgressMap = new Map();
    this.checklistsMap = new Map();
    this.planHistoryMap = new Map();
    this.resumeDraftsMap = new Map();
    
    // Cleanup expired sessions every hour
    setInterval(() => {
      this.cleanupExpiredSessions();
    }, 60 * 60 * 1000);
  }

  async createResume(insertResume: InsertResume): Promise<Resume> {
    const id = randomUUID();
    const now = new Date();
    const resume: Resume = { 
      ...insertResume, 
      id,
      createdAt: now,
      updatedAt: now,
      snapshot: insertResume.snapshot as ResumeSnapshot | null,
      analysis: insertResume.analysis as AnalysisResult | null,
      coaching: insertResume.coaching as CoachingSuggestions | null,
      careerPlan: insertResume.careerPlan as CareerPlan | null,
      jobDescription: insertResume.jobDescription || null
    };
    this.resumes.set(id, resume);
    return resume;
  }

  async getResume(id: string): Promise<Resume | undefined> {
    return this.resumes.get(id);
  }

  async getResumeByHash(hash: string): Promise<Resume | undefined> {
    return Array.from(this.resumes.values()).find(
      (resume) => resume.fileHash === hash
    );
  }

  async updateResumeSnapshot(id: string, snapshot: ResumeSnapshot): Promise<Resume> {
    const resume = this.resumes.get(id);
    if (!resume) {
      throw new Error("Resume not found");
    }
    
    const updated = { 
      ...resume, 
      snapshot, 
      updatedAt: new Date() 
    };
    this.resumes.set(id, updated);
    return updated;
  }

  async updateResumeAnalysis(id: string, analysis: AnalysisResult): Promise<Resume> {
    const resume = this.resumes.get(id);
    if (!resume) {
      throw new Error("Resume not found");
    }
    
    const updated = { 
      ...resume, 
      analysis: analysis as AnalysisResult, 
      updatedAt: new Date() 
    };
    this.resumes.set(id, updated);
    return updated;
  }

  async updateResumeCoaching(id: string, coaching: CoachingSuggestions): Promise<Resume> {
    const resume = this.resumes.get(id);
    if (!resume) {
      throw new Error("Resume not found");
    }
    
    const updated = { 
      ...resume, 
      coaching: coaching as CoachingSuggestions, 
      updatedAt: new Date() 
    };
    this.resumes.set(id, updated);
    return updated;
  }

  async updateResumeCareerPlan(id: string, careerPlan: CareerPlan): Promise<Resume> {
    const resume = this.resumes.get(id);
    if (!resume) {
      throw new Error("Resume not found");
    }
    
    const updated = { 
      ...resume, 
      careerPlan: careerPlan as CareerPlan, 
      updatedAt: new Date() 
    };
    this.resumes.set(id, updated);
    return updated;
  }

  async updateResume(id: string, data: Partial<Resume>): Promise<Resume> {
    const resume = this.resumes.get(id);
    if (!resume) {
      throw new Error("Resume not found");
    }
    
    const updated = { 
      ...resume, 
      ...data, 
      updatedAt: new Date() 
    };
    this.resumes.set(id, updated);
    return updated;
  }

  async createSession(insertSession: InsertSession): Promise<Session> {
    const id = randomUUID();
    const session: Session = { 
      ...insertSession, 
      id,
      createdAt: new Date(),
      resumeId: insertSession.resumeId || null,
      ephemeral: insertSession.ephemeral !== undefined ? insertSession.ephemeral : true
    };
    this.sessions.set(id, session);
    return session;
  }

  async getSession(id: string): Promise<Session | undefined> {
    return this.sessions.get(id);
  }

  async getSessionByRequestId(requestId: string): Promise<Session | undefined> {
    return Array.from(this.sessions.values()).find(
      (session) => session.requestId === requestId
    );
  }

  async updateSessionStatus(id: string, status: string): Promise<Session> {
    const session = this.sessions.get(id);
    if (!session) {
      throw new Error("Session not found");
    }
    
    const updated = { ...session, status };
    this.sessions.set(id, updated);
    return updated;
  }

  async cleanupExpiredSessions(): Promise<void> {
    const now = new Date();
    const expiredSessions = Array.from(this.sessions.values()).filter(
      session => session.ephemeral && 
                 session.createdAt && 
                 (now.getTime() - session.createdAt.getTime()) > 24 * 60 * 60 * 1000 // 24 hours
    );
    
    for (const session of expiredSessions) {
      this.sessions.delete(session.id);
      if (session.resumeId) {
        this.resumes.delete(session.resumeId);
      }
    }
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const existingUser = this.users.get(userData.id);
    const now = new Date();
    
    const user: User = {
      ...existingUser,
      ...userData,
      updatedAt: now,
      createdAt: existingUser?.createdAt || now
    };
    
    this.users.set(userData.id, user);
    return user;
  }

  // Career plan operations
  async createCareerPlan(userId: string, planData: InsertCareerPlan): Promise<EnhancedCareerPlan> {
    const id = randomUUID();
    const now = new Date();
    
    const plan: EnhancedCareerPlan = {
      id,
      userId,
      resumeId: planData.resumeId,
      targetRole: planData.targetRole,
      planData: planData.planData,
      status: planData.status || 'active',
      createdAt: now,
      updatedAt: now
    };
    
    this.careerPlansMap.set(id, plan);
    return plan;
  }

  async getCareerPlan(id: string): Promise<EnhancedCareerPlan | undefined> {
    return this.careerPlansMap.get(id);
  }

  async getUserCareerPlans(userId: string): Promise<EnhancedCareerPlan[]> {
    return Array.from(this.careerPlansMap.values())
      .filter(plan => plan.userId === userId);
  }

  async updateCareerPlan(id: string, updates: Partial<InsertCareerPlan>): Promise<EnhancedCareerPlan> {
    const existing = this.careerPlansMap.get(id);
    if (!existing) {
      throw new Error("Career plan not found");
    }
    
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    
    this.careerPlansMap.set(id, updated);
    return updated;
  }

  async deleteCareerPlan(id: string): Promise<void> {
    this.careerPlansMap.delete(id);
  }

  // Course progress operations
  async createCourseProgress(userId: string, progressData: InsertCourseProgress): Promise<CourseProgress> {
    const id = randomUUID();
    const now = new Date();
    
    const progress: CourseProgress = {
      id,
      userId,
      ...progressData,
      createdAt: now
    };
    
    this.courseProgressMap.set(id, progress);
    return progress;
  }

  async getCourseProgress(userId: string, courseId: string): Promise<CourseProgress | undefined> {
    return Array.from(this.courseProgressMap.values())
      .find(progress => progress.userId === userId && progress.courseId === courseId);
  }

  async updateCourseProgress(id: string, updates: Partial<InsertCourseProgress>): Promise<CourseProgress> {
    const existing = this.courseProgressMap.get(id);
    if (!existing) {
      throw new Error("Course progress not found");
    }
    
    const updated = { ...existing, ...updates };
    this.courseProgressMap.set(id, updated);
    return updated;
  }

  async getUserCourseProgress(userId: string): Promise<CourseProgress[]> {
    return Array.from(this.courseProgressMap.values())
      .filter(progress => progress.userId === userId);
  }

  // Learning checklist operations
  async createLearningChecklist(userId: string, checklistData: InsertLearningChecklist): Promise<LearningChecklist> {
    const id = randomUUID();
    const now = new Date();
    
    const checklist: LearningChecklist = {
      id,
      userId,
      ...checklistData,
      createdAt: now
    };
    
    this.checklistsMap.set(id, checklist);
    return checklist;
  }

  async getUserChecklists(userId: string, type?: string): Promise<LearningChecklist[]> {
    return Array.from(this.checklistsMap.values())
      .filter(checklist => {
        if (checklist.userId !== userId) return false;
        if (type && checklist.type !== type) return false;
        return true;
      });
  }

  async updateChecklistItem(id: string, completed: boolean): Promise<LearningChecklist> {
    const existing = this.checklistsMap.get(id);
    if (!existing) {
      throw new Error("Checklist item not found");
    }
    
    const updated = {
      ...existing,
      completed,
      completedAt: completed ? new Date() : null
    };
    
    this.checklistsMap.set(id, updated);
    return updated;
  }

  // Plan history operations
  async savePlanHistory(userId: string, planId: string, snapshot: any, plan: any, reason: string): Promise<PlanHistory> {
    const id = randomUUID();
    const now = new Date();
    
    const history: PlanHistory = {
      id,
      userId,
      careerPlanId: planId,
      resumeId: snapshot.id || 'unknown',
      snapshotData: snapshot,
      planData: plan,
      reason,
      createdAt: now
    };
    
    this.planHistoryMap.set(id, history);
    return history;
  }

  async getPlanHistory(userId: string): Promise<PlanHistory[]> {
    return Array.from(this.planHistoryMap.values())
      .filter(history => history.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  // Resume builder operations
  async createResumeDraft(userId: string, draftData: InsertResumeBuilderDraft): Promise<ResumeBuilderDraft> {
    const id = randomUUID();
    const now = new Date();
    
    const draft: ResumeBuilderDraft = {
      id,
      userId,
      ...draftData,
      createdAt: now,
      updatedAt: now
    };
    
    this.resumeDraftsMap.set(id, draft);
    return draft;
  }

  async getUserResumeDrafts(userId: string): Promise<ResumeBuilderDraft[]> {
    return Array.from(this.resumeDraftsMap.values())
      .filter(draft => draft.userId === userId);
  }

  async updateResumeDraft(id: string, updates: Partial<InsertResumeBuilderDraft>): Promise<ResumeBuilderDraft> {
    const existing = this.resumeDraftsMap.get(id);
    if (!existing) {
      throw new Error("Resume draft not found");
    }
    
    const updated = {
      ...existing,
      ...updates,
      updatedAt: new Date()
    };
    
    this.resumeDraftsMap.set(id, updated);
    return updated;
  }

  async deleteResumeDraft(id: string): Promise<void> {
    this.resumeDraftsMap.delete(id);
  }

  // Learning Plan operations
  async saveLearningPlan(resumeId: string, learningPlan: any): Promise<void> {
    this.learningPlans.set(resumeId, learningPlan);
  }

  async getLearningPlan(resumeId: string): Promise<any | null> {
    return this.learningPlans.get(resumeId) || null;
  }

  async updateLearningProgress(progress: any): Promise<any> {
    const { planId, moduleTitle, isCompleted, notes, rating, timeSpent, completedAt } = progress;
    
    if (!this.learningProgress.has(planId)) {
      this.learningProgress.set(planId, []);
    }
    
    const progressList = this.learningProgress.get(planId)!;
    const existingIndex = progressList.findIndex(p => p.moduleTitle === moduleTitle);
    
    const progressEntry = {
      id: randomUUID(),
      planId,
      moduleTitle,
      isCompleted,
      notes,
      rating,
      timeSpent,
      completedAt,
      createdAt: new Date()
    };
    
    if (existingIndex >= 0) {
      progressList[existingIndex] = progressEntry;
    } else {
      progressList.push(progressEntry);
    }
    
    return progressEntry;
  }

  // Cleanup operations
  async cleanupExpiredSessions(): Promise<void> {
    const now = new Date();
    const expiredThreshold = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours ago
    
    const expiredSessions = Array.from(this.sessions.values()).filter(
      session => session.ephemeral && session.createdAt && session.createdAt < expiredThreshold
    );
    
    for (const session of expiredSessions) {
      this.sessions.delete(session.id);
      if (session.resumeId) {
        this.resumes.delete(session.resumeId);
      }
    }
    
    console.log(`Cleaned up ${expiredSessions.length} expired sessions`);
  }
}

export const storage = new MemStorage();
