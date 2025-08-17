import { 
  type Resume, 
  type InsertResume, 
  type Session, 
  type InsertSession, 
  type ResumeSnapshot, 
  type AnalysisResult, 
  type CoachingSuggestions, 
  type CareerPlan,
  type User,
  type UpsertUser,
  resumeTable,
  sessionTable,
  users
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";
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
  
  // Basic learning plan operations
  saveLearningPlan(resumeId: string, learningPlan: any): Promise<void>;
  getLearningPlan(resumeId: string): Promise<any | null>;
  updateLearningProgress(progress: any): Promise<any>;
  cleanupSessions(): Promise<void>;
}

// Simple in-memory storage for development
export class MemStorage implements IStorage {
  private resumes: Map<string, Resume> = new Map();
  private sessions: Map<string, Session> = new Map();
  private users: Map<string, User> = new Map();
  private learningPlans: Map<string, any> = new Map();

  async createResume(insertResume: InsertResume): Promise<Resume> {
    const id = randomUUID();
    const now = new Date();
    const resume: Resume = { 
      ...insertResume, 
      id,
      createdAt: now,
      updatedAt: now,
      snapshot: insertResume.snapshot || null,
      analysis: insertResume.analysis || null,
      coaching: insertResume.coaching || null,
      careerPlan: insertResume.careerPlan || null,
      jobDescription: insertResume.jobDescription || null,
      mode: insertResume.mode || "quality",
      fileName: insertResume.fileName || null,
      fileHash: insertResume.fileHash || null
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
      analysis, 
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
      coaching, 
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
      careerPlan, 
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
    const now = new Date();
    const session: Session = { 
      ...insertSession, 
      id,
      createdAt: now,
      updatedAt: now,
      requestId: insertSession.requestId || null,
      resumeId: insertSession.resumeId || null,
      status: insertSession.status || null,
      ephemeral: insertSession.ephemeral || null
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
    
    const updated = { 
      ...session, 
      status, 
      updatedAt: new Date() 
    };
    this.sessions.set(id, updated);
    return updated;
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const now = new Date();
    const user: User = {
      id: userData.id || randomUUID(),
      email: userData.email || null,
      firstName: userData.firstName || null,
      lastName: userData.lastName || null,
      profileImageUrl: userData.profileImageUrl || null,
      createdAt: now,
      updatedAt: now
    };
    this.users.set(user.id, user);
    return user;
  }

  async saveLearningPlan(resumeId: string, learningPlan: any): Promise<void> {
    this.learningPlans.set(resumeId, learningPlan);
  }

  async getLearningPlan(resumeId: string): Promise<any | null> {
    return this.learningPlans.get(resumeId) || null;
  }

  async updateLearningProgress(progress: any): Promise<any> {
    // Simple implementation - just return the progress
    return progress;
  }

  async cleanupSessions(): Promise<void> {
    // Remove sessions older than 24 hours
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    for (const [id, session] of Array.from(this.sessions.entries())) {
      if (session.createdAt && session.createdAt < oneDayAgo) {
        this.sessions.delete(id);
      }
    }
  }
}

export const storage = new MemStorage();