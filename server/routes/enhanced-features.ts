import { Router } from "express";
import { z } from "zod";

const router = Router();

// Mock data for development - replace with actual database calls
const mockLoginHistory = [
  {
    id: "1",
    timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30 minutes ago
    ipAddress: "192.168.1.100",
    location: "New York, USA",
    sessionDuration: 1800,
    status: "active" as const
  },
  {
    id: "2", 
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(), // 6 hours ago
    ipAddress: "192.168.1.100",
    location: "New York, USA", 
    sessionDuration: 2400,
    status: "ended" as const
  },
  {
    id: "3",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(), // 1 day ago
    ipAddress: "10.0.0.1",
    location: "San Francisco, USA",
    sessionDuration: 3600,
    status: "ended" as const
  }
];

const mockMotivationalQuotes = [
  {
    id: "1",
    quote: "Success is not final, failure is not fatal: it is the courage to continue that counts.",
    author: "Winston Churchill",
    category: "motivation" as const,
    tags: ["courage", "persistence", "success"]
  },
  {
    id: "2", 
    quote: "Your career is a marathon, not a sprint. Pace yourself and focus on continuous improvement.",
    author: "Professional Coach",
    category: "career" as const,
    tags: ["patience", "growth", "improvement"]
  },
  {
    id: "3",
    quote: "The beautiful thing about learning is that no one can take it away from you.",
    author: "B.B. King",
    category: "learning" as const,
    tags: ["education", "knowledge", "growth"]
  },
  {
    id: "4",
    quote: "Success is walking from failure to failure with no loss of enthusiasm.",
    author: "Winston Churchill", 
    category: "success" as const,
    tags: ["resilience", "optimism", "persistence"]
  },
  {
    id: "5",
    quote: "It does not matter how slowly you go as long as you do not stop.",
    author: "Confucius",
    category: "perseverance" as const,
    tags: ["persistence", "patience", "progress"]
  }
];

const mockMarketInsights = {
  "full-stack-developer": {
    id: "1",
    role: "Full Stack Developer",
    marketSafety: "safe" as const,
    entryTiming: "excellent" as const,
    insights: [
      "High demand across all industries with 15% year-over-year growth",
      "Remote work opportunities increased by 40% in 2024",
      "Companies are seeking developers with both frontend and backend expertise",
      "Average salary ranges from $75,000 to $130,000 depending on experience"
    ],
    demandScore: 85,
    salaryTrend: "rising" as const,
    skillsInDemand: ["React", "Node.js", "TypeScript", "Python", "AWS", "Docker"],
    lastUpdated: new Date().toISOString()
  },
  "data-scientist": {
    id: "2",
    role: "Data Scientist", 
    marketSafety: "safe" as const,
    entryTiming: "good" as const,
    insights: [
      "Growing demand for AI/ML expertise across industries",
      "Healthcare and finance sectors leading hiring",
      "Python and R remain the top required skills",
      "Entry-level positions require strong statistics background"
    ],
    demandScore: 78,
    salaryTrend: "rising" as const,
    skillsInDemand: ["Python", "R", "SQL", "Machine Learning", "Statistics", "Tableau"],
    lastUpdated: new Date().toISOString()
  }
};

// Login History endpoints
router.get('/api/login-history', (req, res) => {
  res.json(mockLoginHistory);
});

router.get('/api/security-settings', (req, res) => {
  res.json({
    twoFactorEnabled: false,
    loginNotifications: true,
    sessionTimeout: "30 minutes"
  });
});

// Motivational Quotes endpoints
router.get('/api/motivational-quotes/:category?', (req, res) => {
  const { category } = req.params;
  
  let filteredQuotes = mockMotivationalQuotes;
  if (category) {
    filteredQuotes = mockMotivationalQuotes.filter(quote => quote.category === category);
  }
  
  res.json(filteredQuotes);
});

// Market Insights endpoints  
router.get('/api/market-insights/:role?', (req, res) => {
  const { role } = req.params;
  
  if (role && mockMarketInsights[role as keyof typeof mockMarketInsights]) {
    res.json(mockMarketInsights[role as keyof typeof mockMarketInsights]);
  } else {
    // Return default insights for unknown roles
    res.json({
      id: "default",
      role: role || "Professional",
      marketSafety: "moderate" as const,
      entryTiming: "fair" as const,
      insights: [
        "Market analysis pending for this role",
        "Consider researching industry trends",
        "Network with professionals in your target field"
      ],
      demandScore: 65,
      salaryTrend: "stable" as const,
      skillsInDemand: ["Communication", "Problem Solving", "Adaptability"],
      lastUpdated: new Date().toISOString()
    });
  }
});

// Resume Checklist endpoints
router.get('/api/resume-checklist/:courseId', (req, res) => {
  const { courseId } = req.params;
  
  // Return checklist if it exists for the course
  res.json({
    id: `checklist-${courseId}`,
    courseName: "JavaScript Fundamentals",
    checklistItems: [
      {
        id: "1",
        title: "Add JavaScript to Skills Section",
        description: "Include JavaScript, ES6, and modern JS frameworks in your technical skills",
        completed: false,
        priority: "high" as const
      },
      {
        id: "2", 
        title: "Update Project Descriptions",
        description: "Highlight JavaScript projects with quantifiable results and technologies used",
        completed: false,
        priority: "high" as const
      },
      {
        id: "3",
        title: "Include Relevant Certifications",
        description: "Add any JavaScript or web development certifications to your education section", 
        completed: false,
        priority: "medium" as const
      },
      {
        id: "4",
        title: "Optimize Keywords for ATS",
        description: "Ensure your resume includes keywords from job descriptions you're targeting",
        completed: false,
        priority: "medium" as const
      },
      {
        id: "5",
        title: "Proofread Technical Terms",
        description: "Double-check spelling and capitalization of all technical terms and frameworks",
        completed: false,
        priority: "low" as const
      }
    ],
    downloadedAt: undefined,
    completedAt: undefined
  });
});

router.post('/api/resume-checklist/generate', (req, res) => {
  const { courseId, courseName } = req.body;
  
  // Generate checklist based on course
  res.json({
    success: true,
    message: `Checklist generated for ${courseName}`,
    checklistId: `checklist-${courseId}`
  });
});

router.post('/api/resume-checklist/download', (req, res) => {
  const { courseId, completedItems } = req.body;
  
  // Generate PDF content (in real app, use a PDF library)
  const pdfContent = `Resume Improvement Checklist
  
Course Completed: JavaScript Fundamentals
Generated: ${new Date().toLocaleDateString()}

✅ Completed Items: ${completedItems?.length || 0}

High Priority Actions:
- Add JavaScript to Skills Section
- Update Project Descriptions with JavaScript technologies
- Include quantifiable results in experience bullets

Medium Priority Actions:  
- Add relevant certifications
- Optimize ATS keywords
- Update LinkedIn profile to match resume

Low Priority Actions:
- Proofread technical terms
- Ensure consistent formatting
- Check contact information accuracy

Next Steps:
1. Apply these changes to your resume
2. Test with job applications
3. Track response rates
4. Iterate based on feedback

Generated by Mithra Career Guidance Platform`;

  res.json({
    success: true,
    content: pdfContent,
    filename: `JavaScript-Fundamentals-Resume-Checklist.pdf`
  });
});

// Learning Checklists endpoints
router.get('/api/learning-checklists/:timeframe', (req, res) => {
  const { timeframe } = req.params;
  
  const checklists = {
    daily: [
      { id: "1", title: "Complete one coding challenge", completed: false },
      { id: "2", title: "Read tech articles for 15 minutes", completed: true },
      { id: "3", title: "Practice typing/keyboard shortcuts", completed: false }
    ],
    weekly: [
      { id: "1", title: "Complete JavaScript course module", completed: true },
      { id: "2", title: "Build a small project", completed: false },
      { id: "3", title: "Review and update resume", completed: false },
      { id: "4", title: "Network with 2 professionals", completed: false }
    ],
    monthly: [
      { id: "1", title: "Complete full course certification", completed: false },
      { id: "2", title: "Apply to 10 relevant positions", completed: false },
      { id: "3", title: "Update portfolio website", completed: true }
    ]
  };
  
  res.json(checklists[timeframe as keyof typeof checklists] || []);
});

router.patch('/api/learning-checklists/:id', (req, res) => {
  const { id } = req.params;
  const { completed } = req.body;
  
  res.json({
    success: true,
    message: `Checklist item ${id} marked as ${completed ? 'completed' : 'pending'}`
  });
});

// Course Progress endpoints
router.get('/api/course-progress', (req, res) => {
  res.json([
    {
      id: "1",
      courseTitle: "JavaScript Fundamentals",
      platform: "YouTube",
      duration: "8 hours",
      progress: 75,
      completed: false
    },
    {
      id: "2", 
      courseTitle: "React Development",
      platform: "Coursera",
      duration: "12 hours",
      progress: 45,
      completed: false
    },
    {
      id: "3",
      courseTitle: "Node.js Basics", 
      platform: "YouTube",
      duration: "6 hours", 
      progress: 100,
      completed: true
    }
  ]);
});

router.patch('/api/course-progress/:id', (req, res) => {
  const { id } = req.params;
  const { completed, completedAt } = req.body;
  
  res.json({
    success: true,
    message: `Course ${id} marked as ${completed ? 'completed' : 'in progress'}`,
    completedAt: completed ? (completedAt || new Date().toISOString()) : null
  });
});

export default router;