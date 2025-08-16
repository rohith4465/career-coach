import { type Resume, type InsertResume, type Session, type InsertSession, type ResumeSnapshot, type AnalysisResult, type CoachingSuggestions, type CareerPlan } from "@shared/schema";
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
  
  // Cleanup operations (for ephemeral mode)
  cleanupExpiredSessions(): Promise<void>;
}

export class MemStorage implements IStorage {
  private resumes: Map<string, Resume>;
  private sessions: Map<string, Session>;

  constructor() {
    this.resumes = new Map();
    this.sessions = new Map();
    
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
}

export const storage = new MemStorage();
