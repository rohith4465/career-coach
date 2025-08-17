import type { Express } from "express";
import { createServer, type Server } from "http";
import multer from "multer";
import { randomUUID } from "crypto";
import { storage } from "./storage";
import { parseResumeFile } from "./services/resume-parser";
import { analyzeResumeWithJD, analyzeResumeQuality, generateCareerPlan, getRoleTemplate } from "./services/gemini-clean";
import { generatePersonalizedCoaching } from "./services/ai-coach-new";
import { sanitizeCoaching } from "./services/coach-filter";
import { generateReportPDF } from "./services/pdf-generator";
import { 
  parseRequestSchema, 
  analyzeRequestSchema, 
  coachRequestSchema, 
  careerPlanRequestSchema, 
  exportRequestSchema,
  updateSnapshotRequestSchema,
  learningPlanRequestSchema 
} from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { generateEnhancedCareerPlan } from "./services/enhanced-career-plan";
import { searchCourses } from "./services/course-integration";
import enhancedFeaturesRouter from "./routes/enhanced-features";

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
  // Setup authentication
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });
  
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

      // Check cache first with extended timeout for AI parsing
      const { snapshot, hash } = await withTimeout(
        parseResumeFile(req.file.buffer, req.file.originalname),
        45000 // 45s timeout for AI parsing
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
            45000 // 45s timeout - increased for AI analysis
          )
        );
      } else if (role && getRoleTemplate(role)) {
        // ATS mode with role template
        mode = "ats";
        const template = getRoleTemplate(role)!;
        analysis = await withRetry(() => 
          withTimeout(
            analyzeResumeWithJD(resume.snapshot!, template),
            45000 // 45s timeout - increased for AI analysis
          )
        );
      } else {
        // Quality mode without JD
        analysis = await withRetry(() => 
          withTimeout(
            analyzeResumeQuality(resume.snapshot!),
            45000 // 45s timeout - increased for AI analysis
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
          generatePersonalizedCoaching(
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

  // Update Snapshot endpoint
  app.post('/api/update-snapshot', async (req, res) => {
    try {
      const { resumeId, snapshot, requestId } = req.body;
      
      if (!resumeId || !snapshot) {
        return res.status(400).json({ message: 'Missing required fields' });
      }
      
      // Update resume snapshot in storage
      await storage.updateResumeSnapshot(resumeId, snapshot);
      
      res.json({ 
        message: 'Snapshot updated successfully',
        resumeId 
      });
    } catch (error) {
      console.error('Update snapshot error:', error);
      res.status(500).json({ message: 'Failed to update snapshot' });
    }
  });

  // Generate personalized learning plan
  app.post('/api/generate-learning-plan', async (req, res) => {
    try {
      const validatedData = learningPlanRequestSchema.parse(req.body);
      const { resumeId, targetRole, skillLevel, learningStyle, timeCommitment, requestId } = validatedData;
      
      // Get resume data
      const resume = await storage.getResume(resumeId);
      if (!resume || !resume.snapshot) {
        return res.status(404).json({ error: 'Resume not found or not parsed' });
      }

      console.log('🎓 Generating personalized learning plan...');
      
      // Generate learning plan
      const { generatePersonalizedLearningPlan } = await import('./services/learning-plan-generator');
      const learningPlan = await generatePersonalizedLearningPlan({
        resume: resume.snapshot,
        targetRole,
        skillLevel,
        learningStyle,
        timeCommitment
      });

      // Store learning plan
      await storage.saveLearningPlan(resumeId, learningPlan);
      
      console.log('✅ Learning plan generated successfully');
      res.json({ learningPlan });
      
    } catch (error) {
      console.error('Learning plan generation failed:', error);
      res.status(500).json({ 
        error: 'Failed to generate learning plan',
        details: error instanceof Error ? error.message : String(error)
      });
    }
  });

  // Get learning plan
  app.get('/api/learning-plan/:resumeId', async (req, res) => {
    try {
      const { resumeId } = req.params;
      
      // For demo purposes, generate a sample learning plan based on resume
      const resume = await storage.getResume(resumeId);
      if (!resume || !resume.snapshot) {
        return res.status(404).json({ error: 'Resume not found' });
      }

      const sampleLearningPlan = {
        id: resumeId,
        targetRole: 'Full Stack Developer',
        skillLevel: 'Beginner',
        estimatedDuration: '3-6 months',
        modules: [
          {
            title: 'JavaScript Fundamentals',
            duration: '4 weeks',
            progress: 30,
            completed: false,
            courses: [
              { title: 'JavaScript Basics', provider: 'freeCodeCamp', url: 'https://youtube.com/watch?v=PkZNo7MFNFg' }
            ]
          },
          {
            title: 'React Development', 
            duration: '6 weeks',
            progress: 0,
            completed: false,
            courses: [
              { title: 'React Complete Course', provider: 'Coursera', url: 'https://coursera.org/learn/react' }
            ]
          },
          {
            title: 'Backend Development',
            duration: '4 weeks', 
            progress: 0,
            completed: false,
            courses: [
              { title: 'Node.js Tutorial', provider: 'YouTube', url: 'https://youtube.com/watch?v=TlB_eWDSMt4' }
            ]
          }
        ],
        createdAt: new Date().toISOString()
      };
      
      res.json({ learningPlan: sampleLearningPlan });
    } catch (error) {
      console.error('Failed to get learning plan:', error);
      res.status(500).json({ error: 'Failed to retrieve learning plan' });
    }
  });

  // Update learning progress
  app.post('/api/learning-progress', async (req, res) => {
    try {
      const { planId, moduleTitle, isCompleted, notes, rating, timeSpent } = req.body;
      
      const progress = await storage.updateLearningProgress({
        planId,
        moduleTitle,
        isCompleted: isCompleted === 'true',
        notes,
        rating: rating ? parseInt(rating) : undefined,
        timeSpent: timeSpent ? parseInt(timeSpent) : undefined,
        completedAt: isCompleted === 'true' ? new Date() : undefined
      });
      
      res.json({ progress });
    } catch (error) {
      console.error('Failed to update learning progress:', error);
      res.status(500).json({ error: 'Failed to update progress' });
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

  // Enhanced career plan GET endpoint
  app.get("/api/enhanced-career-plan/:resumeId/:targetRole?", async (req, res) => {
    try {
      const { resumeId, targetRole } = req.params;
      
      const resume = await storage.getResume(resumeId);
      if (!resume || !resume.snapshot) {
        return res.status(404).json({ error: "Resume not found" });
      }

      // Extract role from resume mode if not provided in params
      const selectedRole = targetRole || (resume.mode?.includes(':') ? resume.mode.split(':')[1] : 'professional');
      console.log(`🎯 Career Plan for role: ${selectedRole}`);
      
      // Create dynamic career plan based on selected role
      let careerPlan: any;
      
      if (selectedRole === 'lawyer') {
        careerPlan = {
          targetRole: 'Lawyer',
          readinessScore: 45,
          timeToReady: "12-18 months",
          currentLevel: "Law Student/Graduate",
          roadmap: {
            month1: {
              title: "Legal Foundation & Bar Prep",
              tasks: [
                "Complete bar examination preparation course",
                "Study constitutional law and civil procedure", 
                "Practice legal writing and case analysis",
                "Join local bar association as student member"
              ],
              resources: [
                { type: "Coursera", title: "Introduction to American Law", url: "https://coursera.org/learn/american-law" },
                { type: "YouTube", title: "Bar Exam Preparation", url: "https://youtube.com/watch?v=legal-prep" }
              ]
            },
            month2: {
              title: "Specialization & Practice",
              tasks: [
                "Choose legal specialization area",
                "Complete internship at law firm",
                "Develop client communication skills", 
                "Build professional legal network"
              ],
              resources: [
                { type: "YouTube", title: "Legal Practice Management", url: "https://youtube.com/watch?v=legal-practice" },
                { type: "Coursera", title: "Legal Ethics", url: "https://coursera.org/learn/legal-ethics" }
              ]
            },
            month3: {
              title: "Career Development",
              tasks: [
                "Pass bar examination",
                "Secure junior associate position",
                "Develop courtroom presentation skills",
                "Build client portfolio"
              ],
              resources: [
                { type: "YouTube", title: "Courtroom Advocacy Skills", url: "https://youtube.com/watch?v=courtroom-skills" },
                { type: "Coursera", title: "Legal Career Development", url: "https://coursera.org/learn/legal-career" }
              ]
            }
          },
          skills: {
            current: Array.isArray(resume.snapshot?.skills) ? resume.snapshot.skills : 
                     (resume.snapshot?.skills?.technical || resume.snapshot?.skills?.soft || []),
            gaps: ["Legal Research", "Case Analysis", "Client Relations", "Court Procedures", "Contract Law"]
          },
          projects: [
            { title: "Legal Research Portfolio", tech: "Legal Writing", priority: "High" },
            { title: "Mock Trial Participation", tech: "Advocacy Skills", priority: "High" },
            { title: "Legal Clinic Volunteer Work", tech: "Client Service", priority: "Medium" }
          ]
        };
      } else if (selectedRole === 'full-stack-developer') {
        careerPlan = {
          targetRole: 'Full Stack Developer',
          readinessScore: 65,
          timeToReady: "3-6 months",
          currentLevel: "Entry Level",
          roadmap: {
            month1: {
              title: "Foundation Building",
              tasks: [
                "Complete JavaScript fundamentals course",
                "Build 2 simple projects with HTML/CSS/JS",
                "Set up GitHub profile and portfolio",
                "Learn Git version control basics"
              ],
              resources: [
                { type: "YouTube", title: "JavaScript Full Course", url: "https://youtube.com/watch?v=PkZNo7MFNFg" },
                { type: "Coursera", title: "Web Development Basics", url: "https://coursera.org/learn/web-development" }
              ]
            },
            month2: {
              title: "Framework Mastery",
              tasks: [
                "Learn React.js framework",
                "Build 3 React projects",
                "Understand component lifecycle",
                "Practice state management"
              ],
              resources: [
                { type: "YouTube", title: "React Complete Guide", url: "https://youtube.com/watch?v=Ke90Tje7VS0" },
                { type: "Coursera", title: "React for Beginners", url: "https://coursera.org/learn/react" }
              ]
            },
            month3: {
              title: "Backend Development",
              tasks: [
                "Learn Node.js and Express",
                "Understand databases (SQL/NoSQL)",
                "Build REST APIs",
                "Deploy applications to cloud"
              ],
              resources: [
                { type: "YouTube", title: "Node.js Tutorial", url: "https://youtube.com/watch?v=TlB_eWDSMt4" },
                { type: "Coursera", title: "Server-side Development", url: "https://coursera.org/learn/server-side" }
              ]
            }
          },
          skills: {
            current: Array.isArray(resume.snapshot?.skills) ? resume.snapshot.skills : 
                     (resume.snapshot?.skills?.technical || resume.snapshot?.skills?.soft || []),
            gaps: ["React", "Node.js", "TypeScript", "AWS", "MongoDB"]
          },
          projects: [
            { title: "Portfolio Website", tech: "HTML/CSS/JS", priority: "High" },
            { title: "Todo App", tech: "React", priority: "Medium" },
            { title: "REST API", tech: "Node.js", priority: "Medium" }
          ]
        };
      } else {
        // Generic career plan for other roles
        const roleTitle = selectedRole.replace('-', ' ').replace(/\b\w/g, (l: string) => l.toUpperCase());
        careerPlan = {
          targetRole: roleTitle,
          readinessScore: 50,
          timeToReady: "6-12 months",
          currentLevel: "Entry Level",
          roadmap: {
            month1: {
              title: "Foundation Building",
              tasks: [
                `Learn ${roleTitle} fundamentals`,
                "Build foundational knowledge",
                "Network with professionals",
                "Create learning plan"
              ],
              resources: [
                { type: "YouTube", title: `${roleTitle} Basics`, url: "https://youtube.com/search?q=" + selectedRole },
                { type: "Coursera", title: `Introduction to ${roleTitle}`, url: "https://coursera.org/search?query=" + selectedRole }
              ]
            },
            month2: {
              title: "Skill Development", 
              tasks: [
                "Develop core competencies",
                "Gain practical experience",
                "Complete relevant certifications",
                "Build portfolio projects"
              ],
              resources: [
                { type: "YouTube", title: `${roleTitle} Advanced`, url: "https://youtube.com/search?q=" + selectedRole + "+advanced" },
                { type: "Coursera", title: `${roleTitle} Specialization`, url: "https://coursera.org/search?query=" + selectedRole + "+specialization" }
              ]
            },
            month3: {
              title: "Professional Growth",
              tasks: [
                "Apply for relevant positions",
                "Build professional network", 
                "Develop leadership skills",
                "Pursue advanced opportunities"
              ],
              resources: [
                { type: "YouTube", title: `${roleTitle} Career Tips`, url: "https://youtube.com/search?q=" + selectedRole + "+career" },
                { type: "Coursera", title: `${roleTitle} Professional Development`, url: "https://coursera.org/search?query=" + selectedRole + "+professional" }
              ]
            }
          },
          skills: {
            current: Array.isArray(resume.snapshot?.skills) ? resume.snapshot.skills : 
                     (resume.snapshot?.skills?.technical || resume.snapshot?.skills?.soft || []),
            gaps: ["Industry Knowledge", "Professional Skills", "Communication", "Leadership"]
          },
          projects: [
            { title: `${roleTitle} Portfolio Project`, tech: "Industry Tools", priority: "High" },
            { title: "Professional Development Plan", tech: "Career Planning", priority: "Medium" }
          ]
        };
      }
      
      res.json({
        ...careerPlan,
        resumeId,
        targetRole: selectedRole,
        generatedAt: new Date().toISOString()
      });

    } catch (error) {
      console.error("Enhanced career plan error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Career plan generation failed" 
      });
    }
  });

  // Enhanced Career Plan Endpoint with Real-Time Courses
  app.post("/api/enhanced-career-plan", async (req, res) => {
    try {
      const { resumeId, targetRole, requestId } = req.body;
      
      const resume = await storage.getResume(resumeId);
      if (!resume || !resume.snapshot || !resume.analysis) {
        return res.status(404).json({ error: "Resume analysis not found" });
      }

      // Generate enhanced career plan with real-time courses
      const enhancedPlan = await withRetry(() => 
        withTimeout(
          generateEnhancedCareerPlan(
            resume.snapshot!,
            resume.analysis!,
            targetRole
          ),
          90000
        )
      );

      res.json({
        ...enhancedPlan,
        requestId
      });

    } catch (error) {
      console.error(`Enhanced career plan error [${req.body.requestId}]:`, error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Enhanced career plan generation failed" 
      });
    }
  });

  // Course Search Endpoint
  app.post("/api/search-courses", async (req, res) => {
    try {
      const { query, provider, level, duration } = req.body;
      
      const courses = await searchCourses({
        query,
        provider,
        level,
        duration
      });

      res.json({ courses });

    } catch (error) {
      console.error("Course search error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Course search failed" 
      });
    }
  });

  // Course Progress Endpoints
  app.post("/api/course-progress", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const progressData = req.body;
      
      const progress = await storage.createCourseProgress(userId, progressData);
      res.json(progress);

    } catch (error) {
      console.error("Create course progress error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to create course progress" 
      });
    }
  });

  app.get("/api/course-progress", async (req: any, res) => {
    try {
      // For demo purposes, return sample progress data
      const progress = [
        { id: '1', courseTitle: 'JavaScript Fundamentals', completed: false, progress: 30 },
        { id: '2', courseTitle: 'React Development', completed: false, progress: 0 },
        { id: '3', courseTitle: 'Node.js Backend', completed: false, progress: 0 }
      ];
      res.json(progress);

    } catch (error) {
      console.error("Get course progress error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to get course progress" 
      });
    }
  });

  app.patch("/api/course-progress/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const progress = await storage.updateCourseProgress(id, updates);
      res.json(progress);

    } catch (error) {
      console.error("Update course progress error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to update course progress" 
      });
    }
  });

  // Learning Checklist Endpoints
  app.post("/api/learning-checklists", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const checklistData = req.body;
      
      const checklist = await storage.createLearningChecklist(userId, checklistData);
      res.json(checklist);

    } catch (error) {
      console.error("Create checklist error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to create checklist" 
      });
    }
  });

  app.get("/api/learning-checklists/:timeframe", async (req: any, res) => {
    try {
      const { timeframe } = req.params;
      
      // Generate sample checklist based on timeframe
      const checklists = [
        { 
          id: '1', 
          title: 'Complete JavaScript Basics', 
          completed: false, 
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          priority: 'high' 
        },
        { 
          id: '2', 
          title: 'Build React Portfolio Project', 
          completed: false, 
          dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
          priority: 'medium' 
        },
        { 
          id: '3', 
          title: 'Update Resume with New Skills', 
          completed: false, 
          dueDate: new Date(Date.now() + 21 * 24 * 60 * 60 * 1000).toISOString(),
          priority: 'high' 
        }
      ];
      
      res.json(checklists);

    } catch (error) {
      console.error("Get checklists error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to get checklists" 
      });
    }
  });

  app.patch("/api/learning-checklists/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const { completed } = req.body;
      
      const checklist = await storage.updateChecklistItem(id, completed);
      res.json(checklist);

    } catch (error) {
      console.error("Update checklist error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to update checklist" 
      });
    }
  });

  // Career Plan Management Endpoints
  app.post("/api/career-plans", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const planData = req.body;
      
      const plan = await storage.createCareerPlan(userId, planData);
      res.json(plan);

    } catch (error) {
      console.error("Create career plan error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to create career plan" 
      });
    }
  });

  app.get("/api/career-plans", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const plans = await storage.getUserCareerPlans(userId);
      res.json(plans);

    } catch (error) {
      console.error("Get career plans error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to get career plans" 
      });
    }
  });

  app.delete("/api/career-plans/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteCareerPlan(id);
      res.json({ success: true });

    } catch (error) {
      console.error("Delete career plan error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to delete career plan" 
      });
    }
  });

  // Plan History Endpoints
  app.get("/api/plan-history", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const history = await storage.getPlanHistory(userId);
      res.json(history);

    } catch (error) {
      console.error("Get plan history error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to get plan history" 
      });
    }
  });

  // Resume Builder Endpoints
  app.post("/api/resume-drafts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const draftData = req.body;
      
      const draft = await storage.createResumeDraft(userId, draftData);
      res.json(draft);

    } catch (error) {
      console.error("Create resume draft error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to create resume draft" 
      });
    }
  });

  app.get("/api/resume-drafts", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const drafts = await storage.getUserResumeDrafts(userId);
      res.json(drafts);

    } catch (error) {
      console.error("Get resume drafts error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to get resume drafts" 
      });
    }
  });

  app.patch("/api/resume-drafts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      const draft = await storage.updateResumeDraft(id, updates);
      res.json(draft);

    } catch (error) {
      console.error("Update resume draft error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to update resume draft" 
      });
    }
  });

  app.delete("/api/resume-drafts/:id", isAuthenticated, async (req: any, res) => {
    try {
      const { id } = req.params;
      await storage.deleteResumeDraft(id);
      res.json({ success: true });

    } catch (error) {
      console.error("Delete resume draft error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to delete resume draft" 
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

  // Job applications endpoints
  app.get("/api/job-applications", async (req, res) => {
    try {
      const { resumeId } = req.query;
      
      // Return sample job applications for demo
      const sampleApplications = [
        {
          id: '1',
          jobTitle: 'Civil Engineer',
          company: 'L&T Construction',
          location: 'Bangalore',
          salary: '₹6-8 LPA',
          status: 'applied',
          appliedDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
          jobUrl: 'https://careers.larsentoubro.com',
          source: 'Company Website',
          notes: 'Good match for construction background'
        },
        {
          id: '2',
          jobTitle: 'Project Engineer',
          company: 'Tata Projects',
          location: 'Mumbai',
          salary: '₹7-10 LPA',
          status: 'interview',
          appliedDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString(),
          jobUrl: 'https://www.tataprojects.com/careers',
          source: 'LinkedIn',
          notes: 'Interview scheduled for next week'
        },
        {
          id: '3',
          jobTitle: 'Construction Manager',
          company: 'DLF Limited',
          location: 'Delhi NCR',
          salary: '₹10-15 LPA',
          status: 'saved',
          appliedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
          jobUrl: 'https://www.dlf.in/careers',
          source: 'Naukri.com',
          notes: 'Need 2+ years experience'
        }
      ];

      res.json(sampleApplications);
      
    } catch (error) {
      console.error("Get job applications error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to get job applications" 
      });
    }
  });

  app.post("/api/job-applications", async (req, res) => {
    try {
      const jobData = req.body;
      
      // For demo, return the created job with an ID
      const newJob = {
        id: Date.now().toString(),
        ...jobData,
        appliedDate: new Date().toISOString()
      };

      res.json(newJob);
      
    } catch (error) {
      console.error("Create job application error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to create job application" 
      });
    }
  });

  app.patch("/api/job-applications/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      // For demo, return success
      res.json({ id, ...updates, updatedAt: new Date().toISOString() });
      
    } catch (error) {
      console.error("Update job application error:", error);
      res.status(500).json({ 
        error: error instanceof Error ? error.message : "Failed to update job application" 
      });
    }
  });

  // Enhanced features routes
  app.use('/', enhancedFeaturesRouter);

  const httpServer = createServer(app);
  return httpServer;
}
