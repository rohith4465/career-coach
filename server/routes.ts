import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { randomUUID } from "crypto";
import { storage } from "./storage";
import { parseResumeFile } from "./services/resume-parser";
import { analyzeResumeWithJD, analyzeResumeQuality, generateCoachingSuggestions, generateCareerPlan, getRoleTemplate } from "./services/gemini";
import { sanitizeCoaching } from "./services/coach-filter";
import { generateReportPDF } from "./services/pdf-generator";
import { 
  parseRequestSchema, 
  analyzeRequestSchema, 
  coachRequestSchema, 
  careerPlanRequestSchema, 
  exportRequestSchema,
  updateSnapshotRequestSchema 
} from "@shared/schema";

const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and DOCX files are allowed'));
    }
  }
});

// Retry logic utility
async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: Error;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      // Retry on 5xx errors or 429 (rate limit)
      if (error instanceof Error && 
          (error.message.includes('429') || error.message.includes('5'))) {
        if (attempt < maxRetries) {
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt)));
          continue;
        }
      }
      throw error;
    }
  }
  
  throw lastError!;
}

// Timeout utility
function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => 
      setTimeout(() => reject(new Error(`Operation timed out after ${timeoutMs}ms`)), timeoutMs)
    )
  ]);
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Parse endpoint
  app.post("/api/parse", upload.single('resume'), async (req, res) => {
    try {
      const requestId = req.body.requestId || randomUUID();
      
      if (!req.file) {
        return res.status(400).json({ error: "No file uploaded" });
      }

      // Create session
      const session = await storage.createSession({
        requestId,
        status: "parsing",
        ephemeral: true
      });

      // Check cache first
      const { snapshot, hash } = await withTimeout(
        parseResumeFile(req.file.buffer, req.file.originalname),
        20000 // 20s timeout
      );
      
      const existingResume = await storage.getResumeByHash(hash);
      let resume;
      
      if (existingResume) {
        resume = existingResume;
      } else {
        // Create new resume
        resume = await storage.createResume({
          fileName: req.file.originalname,
          fileHash: hash,
          snapshot,
          mode: "quality", // Default mode
          jobDescription: null,
          analysis: null,
          coaching: null,
          careerPlan: null
        });
      }

      // Update session
      await storage.updateSessionStatus(session.id, "complete");

      res.json({
        resumeId: resume.id,
        snapshot: resume.snapshot,
        requestId
      });

    } catch (error) {
      console.error(`Parse error [${req.body.requestId}]:`, error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Parse failed" 
      });
    }
  });

  // Analyze endpoint
  app.post("/api/analyze", async (req, res) => {
    try {
      const { resumeId, jobDescription, role, requestId } = analyzeRequestSchema.parse(req.body);
      
      const resume = await storage.getResume(resumeId);
      if (!resume || !resume.snapshot) {
        return res.status(404).json({ error: "Resume not found or not parsed" });
      }

      const session = await storage.createSession({
        resumeId,
        requestId,
        status: "analyzing",
        ephemeral: true
      });

      let analysis;
      let mode = "quality";
      
      if (jobDescription) {
        // ATS mode with job description
        mode = "ats";
        analysis = await withRetry(() => 
          withTimeout(
            analyzeResumeWithJD(resume.snapshot!, jobDescription),
            15000 // 15s timeout
          )
        );
      } else if (role && getRoleTemplate(role)) {
        // ATS mode with role template
        mode = "ats";
        const template = getRoleTemplate(role)!;
        analysis = await withRetry(() => 
          withTimeout(
            analyzeResumeWithJD(resume.snapshot!, template),
            15000
          )
        );
      } else {
        // Quality mode without JD
        analysis = await withRetry(() => 
          withTimeout(
            analyzeResumeQuality(resume.snapshot!),
            15000
          )
        );
      }
      
      // Always store the selected role if provided
      if (role) {
        const updatedMode = `${mode}:${role}`;
        console.log('🎯 Storing selected role:', role, 'as mode:', updatedMode);
        await storage.updateResume(resumeId, { mode: updatedMode } as any);
      } else {
        console.log('⚠️ No role selected in analyze endpoint');
      }

      // Update resume with analysis  
      await storage.updateResumeAnalysis(resumeId, analysis);
      await storage.updateSessionStatus(session.id, "complete");

      res.json({
        analysis,
        mode,
        requestId
      });

    } catch (error) {
      console.error(`Analysis error [${req.body.requestId}]:`, error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Analysis failed" 
      });
    }
  });

  // Coach endpoint
  app.post("/api/coach", async (req, res) => {
    try {
      const { resumeId, requestId } = coachRequestSchema.parse(req.body);
      
      const resume = await storage.getResume(resumeId);
      if (!resume || !resume.snapshot || !resume.analysis) {
        return res.status(404).json({ error: "Resume not found or not analyzed" });
      }

      const session = await storage.createSession({
        resumeId,
        requestId,
        status: "coaching",
        ephemeral: true
      });

      // Extract selected role from mode field
      const selectedRole = resume.mode?.includes(':') ? resume.mode.split(':')[1] : undefined;
      console.log('🤖 Coach endpoint - mode:', resume.mode, 'selectedRole:', selectedRole);
      
      const rawCoaching = await withRetry(() => 
        withTimeout(
          generateCoachingSuggestions(
            resume.snapshot!, 
            resume.analysis!, 
            resume.jobDescription || undefined,
            selectedRole
          ),
          90000 // 90s timeout - increased for complex AI analysis
        )
      );

      // Sanitize coaching to remove generic template content and ensure evidence-based tips
      const coaching = sanitizeCoaching(
        rawCoaching,
        resume.analysis.red_flags || [], // Using red_flags as gaps
        resume.analysis.missing_keywords || [],
        resume.snapshot,
        resume.analysis,
        selectedRole
      );

      // Update resume with sanitized coaching
      await storage.updateResumeCoaching(resumeId, coaching);
      await storage.updateSessionStatus(session.id, "complete");

      res.json({
        coaching,
        requestId
      });

    } catch (error) {
      console.error(`Coaching error [${req.body.requestId}]:`, error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Coaching failed" 
      });
    }
  });

  // Career plan endpoint
  app.post("/api/career-plan", async (req, res) => {
    try {
      const { resumeId, requestId } = careerPlanRequestSchema.parse(req.body);
      
      const resume = await storage.getResume(resumeId);
      if (!resume || !resume.snapshot || !resume.analysis) {
        return res.status(404).json({ error: "Resume not found or not analyzed" });
      }

      const session = await storage.createSession({
        resumeId,
        requestId,
        status: "planning",
        ephemeral: true
      });

      // Extract selected role from mode field
      const selectedRole = resume.mode?.includes(':') ? resume.mode.split(':')[1] : undefined;
      console.log('📈 Career Plan endpoint - mode:', resume.mode, 'selectedRole:', selectedRole);
      
      const careerPlan = await withRetry(() => 
        withTimeout(
          generateCareerPlan(
            resume.snapshot!, 
            resume.analysis!, 
            resume.coaching || undefined, // Make coaching optional
            selectedRole
          ),
          90000 // 90s timeout - increased for complex AI analysis
        )
      );

      // Update resume with career plan
      await storage.updateResumeCareerPlan(resumeId, careerPlan);
      await storage.updateSessionStatus(session.id, "complete");

      res.json({
        careerPlan,
        requestId
      });

    } catch (error) {
      console.error(`Career plan error [${req.body.requestId}]:`, error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Career plan generation failed" 
      });
    }
  });

  // Export endpoint
  app.post("/api/export", async (req, res) => {
    try {
      const { resumeId, requestId } = exportRequestSchema.parse(req.body);
      
      const resume = await storage.getResume(resumeId);
      if (!resume) {
        return res.status(404).json({ error: "Resume not found" });
      }

      const pdfBuffer = await generateReportPDF(resume);
      
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="resume-analysis-${resume.id}.pdf"`);
      res.send(pdfBuffer);

    } catch (error) {
      console.error(`Export error [${req.body.requestId}]:`, error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Export failed" 
      });
    }
  });

  // Update snapshot endpoint
  app.post("/api/update-snapshot", async (req, res) => {
    try {
      const { resumeId, snapshot, requestId } = updateSnapshotRequestSchema.parse(req.body);
      
      const resume = await storage.getResume(resumeId);
      if (!resume) {
        return res.status(404).json({ error: "Resume not found" });
      }

      const session = await storage.createSession({
        resumeId,
        requestId,
        status: "updating",
        ephemeral: true
      });

      // Update the snapshot in storage
      await storage.updateResumeSnapshot(resumeId, snapshot);
      
      // Get updated resume
      const updatedResume = await storage.getResume(resumeId);
      
      await storage.updateSessionStatus(session.id, "complete");

      res.json({
        snapshot: updatedResume?.snapshot,
        requestId
      });

    } catch (error) {
      console.error(`Update snapshot error [${req.body.requestId}]:`, error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Update failed" 
      });
    }
  });

  // Get role templates
  app.get("/api/role-templates", (req, res) => {
    res.json({
      "data-analyst": "Data Analyst",
      "full-stack-dev": "Full-Stack Developer", 
      "lawyer": "Lawyer",
      "marketing-manager": "Marketing Manager",
      "product-manager": "Product Manager"
    });
  });

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  const httpServer = createServer(app);
  return httpServer;
}
