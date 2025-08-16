// Role templates that match the backend
export const ROLE_TEMPLATES: Record<string, string> = {
  "data-analyst": "Seeking a data analyst with strong SQL, Python, and visualization skills. Experience with statistical analysis, dashboard creation, and business intelligence tools required. Must demonstrate ability to translate complex data into actionable insights.",
  "full-stack-dev": "Looking for a full-stack developer proficient in modern web technologies including React, Node.js, and cloud platforms. Experience with microservices, CI/CD, and agile development methodologies preferred.",
  "lawyer": "Seeking an experienced attorney with strong research, writing, and analytical skills. Must demonstrate expertise in case management, client relations, and legal documentation. Court appearance experience preferred.",
  "marketing-manager": "Marketing manager role requiring digital marketing expertise, campaign management, and analytics skills. Experience with SEO/SEM, social media marketing, and marketing automation platforms essential.",
  "product-manager": "Product manager position requiring strategic thinking, user research, and cross-functional collaboration skills. Experience with product roadmaps, agile methodologies, and data-driven decision making required."
};

// API endpoints
export const API_ENDPOINTS = {
  PARSE: '/api/parse',
  ANALYZE: '/api/analyze',
  COACH: '/api/coach',
  CAREER_PLAN: '/api/career-plan',
  EXPORT: '/api/export',
  UPDATE_SNAPSHOT: '/api/update-snapshot',
  ROLE_TEMPLATES: '/api/role-templates',
  HEALTH: '/api/health',
} as const;

// File upload constraints
export const FILE_CONSTRAINTS = {
  MAX_SIZE: 10 * 1024 * 1024, // 10MB
  ALLOWED_TYPES: ['.pdf', '.docx'],
  ALLOWED_MIME_TYPES: [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ],
} as const;

// Timeout values (in milliseconds)
export const TIMEOUTS = {
  PARSE: 20000,    // 20s
  ANALYZE: 15000,  // 15s
  COACH: 40000,    // 40s
  CAREER_PLAN: 40000, // 40s
  EXPORT: 30000,   // 30s
  UPDATE: 10000,   // 10s
} as const;

// Score thresholds for color coding
export const SCORE_THRESHOLDS = {
  EXCELLENT: 80,
  GOOD: 60,
  FAIR: 40,
} as const;

// Colors for different score ranges
export const SCORE_COLORS = {
  EXCELLENT: "#10B981", // green
  GOOD: "#3B82F6",      // blue
  FAIR: "#F59E0B",      // amber
  POOR: "#EF4444",      // red
} as const;
