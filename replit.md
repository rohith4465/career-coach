# Mithra Resumes - AI-Powered Career Platform

## Overview

This is a full-stack Resume Analyzer and Career Coach web application built with React, Node.js/Express, and TypeScript. The application provides AI-powered resume analysis, coaching suggestions, career planning features, and personalized learning plans. It supports two analysis modes: ATS matching when a job description is provided, or quality assessment for general resume improvement.

The system follows a structured pipeline: upload/parse resume → analyze against job requirements → provide AI coaching → generate career roadmap → create personalized learning plan → export comprehensive reports.

**NEW: Job Search & Application Tracking** - The app now features a comprehensive job search and application tracking system with AI-powered job matching, real-time application status management, and integrated job discovery. Successfully replaced the Learning Plan tab with a unified Job Search & Tracking experience.

**Enhanced Parsing System** - Significantly improved AI parsing with better detection of internship experience, technical skills extraction, and accurate experience year calculation. Test results show successful extraction of Tata Projects internship and 24+ skills from actual resume data.

**GitHub Integration Ready** - Project is prepared for seamless integration into existing GitHub repositories with comprehensive documentation, deployment guides, and environment configuration templates.

## User Preferences

Preferred communication style: Simple, everyday language.
GitHub integration: User wants to integrate the project into their existing GitHub repository for version control and deployment.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript, using Vite for development and building
- **UI Components**: Radix UI primitives with custom shadcn/ui components for consistent design
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design
- **State Management**: React hooks with TanStack Query for server state management
- **Routing**: Wouter for lightweight client-side routing
- **Form Handling**: React Hook Form with Zod validation schemas

### Backend Architecture
- **Server**: Express.js with TypeScript running on Node.js
- **Architecture Pattern**: RESTful API with service-oriented architecture
- **File Processing**: Multer for file uploads with memory storage and file type validation
- **Error Handling**: Centralized error handling middleware with retry logic for external API calls
- **Development**: Hot module replacement with Vite integration for seamless development experience

### Data Storage Solutions
- **Primary Storage**: Drizzle ORM configured for PostgreSQL with schema-first approach
- **Fallback Storage**: In-memory storage implementation for development/testing
- **Database Provider**: Neon Database (serverless PostgreSQL) via connection string
- **Session Management**: Ephemeral sessions with automatic cleanup for temporary data
- **Schema Management**: Centralized schema definitions in shared directory with Zod validation

### Authentication and Authorization
- **Session Storage**: Connect-pg-simple for PostgreSQL-backed sessions
- **Request Tracking**: UUID-based request identification for session correlation
- **Security**: File upload validation, size limits (10MB), and allowed MIME types

### External Service Integrations
- **AI Processing**: 
  - OpenAI GPT-4o for resume parsing, analysis, coaching, and career planning
  - Google Gemini 2.5-Pro for personalized learning plan generation with Coursefy.ai methodology
- **Document Processing**: 
  - PDF and DOCX parsing capabilities with PyResParser integration
  - Enhanced Python-based resume parsing with spaCy and NLTK for improved field extraction
- **File Storage**: Memory-based file handling with support for PDF and DOCX formats
- **Learning Resources**: AI-powered course discovery from YouTube, Coursera, and other platforms
- **Error Recovery**: Retry logic for API failures with exponential backoff

### Key Design Decisions
- **Monorepo Structure**: Unified codebase with shared schemas and types between client and server
- **Type Safety**: End-to-end TypeScript with shared Zod schemas for validation
- **Component Architecture**: Reusable UI components with consistent props interface and test IDs
- **Performance**: Lazy loading, code splitting, and optimized bundle sizes
- **Accessibility**: ARIA labels, semantic HTML, and keyboard navigation support
- **Responsive Design**: Mobile-first approach with progressive enhancement

## External Dependencies

### Core Dependencies
- **OpenAI API**: GPT-4o model for AI-powered resume analysis and coaching
- **Neon Database**: Serverless PostgreSQL for persistent data storage
- **Drizzle Kit**: Database migrations and schema management

### Development Tools
- **Vite**: Build tool and development server with HMR
- **TypeScript**: Static type checking across the entire stack
- **Tailwind CSS**: Utility-first CSS framework
- **Replit Integration**: Development environment optimization and error overlay

### Libraries and Frameworks
- **React Ecosystem**: React 18, TanStack Query, React Hook Form
- **UI Components**: Radix UI primitives, Lucide icons
- **Validation**: Zod for runtime type validation
- **File Processing**: Multer, with placeholders for pdf-parse and mammoth
- **Utilities**: class-variance-authority for component variants, clsx for conditional classes