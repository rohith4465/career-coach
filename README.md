# Mithra Resumes - AI-Powered Career Platform

A comprehensive Resume Analyzer and Career Coach web application that provides intelligent career development tools with dynamic, personalized insights.

## 🚀 Features

### Core Capabilities
- **AI-Powered Resume Parsing** - Advanced extraction using spaCy and NLTK for accurate field detection
- **Dynamic ATS Analysis** - Real-time scoring against job descriptions with detailed gap analysis
- **Intelligent Career Coaching** - Personalized career guidance based on actual resume data
- **Dynamic Career Planning** - Real-time roadmap generation using accumulated analysis insights
- **Job Search & Application Tracking** - Comprehensive job discovery and application management

### AI-Powered Analysis
- **Resume Quality Assessment** - Comprehensive evaluation of resume strength and areas for improvement
- **Skills Gap Analysis** - Identification of missing skills and competencies for target roles
- **Career Switch Intelligence** - Assessment of feasibility for career transitions with readiness scores
- **Personalized Learning Plans** - Customized skill development roadmaps with resource recommendations

### Dynamic Career Intelligence
- **Current Standing Assessment** - Real-time evaluation of career readiness and market position
- **Strategic Career Tracks** - Multiple pathway options with success probabilities and timelines
- **Skills Roadmap** - Prioritized skill development with immediate, 3-month, and 6-month targets
- **Application Strategy** - Tailored job search approach based on individual background and goals

## 🛠️ Technology Stack

### Frontend
- **React 18** with TypeScript for type-safe development
- **Tailwind CSS** with shadcn/ui components for consistent design
- **Vite** for fast development and optimized builds
- **TanStack Query** for efficient server state management
- **Wouter** for lightweight client-side routing

### Backend
- **Node.js/Express** with TypeScript for robust API development
- **Drizzle ORM** with PostgreSQL for reliable data persistence
- **Session Management** with PostgreSQL-backed storage
- **File Processing** support for PDF and DOCX formats

### AI Services
- **OpenAI GPT-4o** for resume parsing, analysis, and coaching
- **Google Gemini 2.5-Pro** for career planning and learning recommendations
- **Advanced NLP** with spaCy and NLTK for enhanced text processing

### Infrastructure
- **Neon Database** for serverless PostgreSQL hosting
- **Replit Deployments** for seamless application deployment
- **Environment-based Configuration** for secure API key management

## 🎯 Key Differentiators

1. **Truly Dynamic Content** - All analysis, coaching, and career plans are generated in real-time based on actual resume data, not static templates

2. **Comprehensive Analysis Pipeline** - Integrates resume parsing → ATS analysis → AI coaching → career planning in a unified workflow

3. **Intelligent Career Positioning** - Provides readiness scores, domain distance analysis, and feasibility assessments for career transitions

4. **Personalized Learning Paths** - Generates customized skill development roadmaps with prioritized learning objectives

5. **Professional-Grade UI** - Clean, responsive interface optimized for both recruiters and job seekers

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- PostgreSQL database (or Neon Database)
- OpenAI API key
- Google Gemini API key

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd mithra-resumes
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Configure the following environment variables:
   ```env
   # Database
   DATABASE_URL=your_postgresql_connection_string
   
   # AI Services
   OPENAI_API_KEY=your_openai_api_key
   GEMINI_API_KEY=your_gemini_api_key
   
   # Session Management
   SESSION_SECRET=your_session_secret
   
   # Authentication (if using Replit Auth)
   REPL_ID=your_repl_id
   REPLIT_DOMAINS=your_domain
   ```

4. **Set up the database**
   ```bash
   npm run db:push
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

The application will be available at `http://localhost:5000`

## 📁 Project Structure

```
mithra-resumes/
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   └── lib/            # Utilities and helpers
├── server/                 # Express backend
│   ├── services/           # Business logic and AI services
│   ├── routes.ts           # API route definitions
│   └── storage.ts          # Data access layer
├── shared/                 # Shared types and schemas
│   └── schema.ts           # Database schema and types
└── README.md
```

## 🔧 Configuration

### Database Setup
The application uses Drizzle ORM with PostgreSQL. Database migrations are handled automatically with:
```bash
npm run db:push
```

### AI Service Configuration
Configure your AI service preferences in the environment variables. The system supports both OpenAI and Gemini APIs for different components.

## 🌐 Deployment

### Replit Deployment
The application is optimized for Replit Deployments:
1. Ensure all environment variables are set in Replit Secrets
2. Click "Deploy" in the Replit interface
3. The application will be available at your `.replit.app` domain

### Manual Deployment
For other platforms:
1. Build the application: `npm run build`
2. Set up your database and environment variables
3. Deploy the `dist` folder and start the Express server

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- OpenAI for providing advanced language models
- Google for Gemini AI capabilities
- The open-source community for excellent tools and libraries

---

**Built with ❤️ for career development and professional growth**