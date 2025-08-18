# Local Development Setup Guide

## Prerequisites

Before running locally, ensure you have:
- **Node.js 18+** installed
- **PostgreSQL** database (local or cloud like Neon/Supabase)
- **API Keys**: OpenAI and Google Gemini
- **Git** for version control

## Step 1: Remove Replit Dependencies

When copying to your local machine, **exclude these Replit-specific files:**

```bash
# DO NOT COPY these files to your local setup:
.replit                    # Replit configuration
repl.nix                   # Nix package configuration  
.cache/                    # Replit cache
.upm/                      # Replit package manager
.pythonlibs/               # Replit Python libs
.local/                    # Replit local files
attached_assets/           # User uploaded files (optional)
```

## Step 2: Environment Variables Setup

Create a `.env` file in your project root:

```env
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/mithra_resumes

# AI Service Keys
OPENAI_API_KEY=sk-your-openai-api-key-here
GEMINI_API_KEY=your-gemini-api-key-here

# Session Secret (generate a random string)
SESSION_SECRET=your-super-secure-random-string-here

# Local Development
NODE_ENV=development
PORT=5000

# Database Details (if using local PostgreSQL)
PGHOST=localhost
PGPORT=5432
PGUSER=your_username
PGPASSWORD=your_password
PGDATABASE=mithra_resumes
```

## Step 3: Database Options

### Option A: Local PostgreSQL (Recommended for development)

**Install PostgreSQL:**
```bash
# macOS
brew install postgresql
brew services start postgresql

# Ubuntu/Debian
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql

# Windows
# Download from https://www.postgresql.org/download/windows/
```

**Create Database:**
```bash
# Connect to PostgreSQL
psql -U postgres

# Create database and user
CREATE DATABASE mithra_resumes;
CREATE USER mithra_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE mithra_resumes TO mithra_user;
\q
```

**Set DATABASE_URL:**
```env
DATABASE_URL=postgresql://mithra_user:your_password@localhost:5432/mithra_resumes
```

### Option B: Cloud Database (Easier setup)

**Neon Database (Recommended):**
1. Go to [neon.tech](https://neon.tech)
2. Create a free account
3. Create a new project
4. Copy the connection string to `DATABASE_URL`

**Supabase:**
1. Go to [supabase.com](https://supabase.com)
2. Create a new project
3. Go to Settings → Database
4. Copy PostgreSQL connection string

## Step 4: Install Dependencies

```bash
# Install Node.js dependencies
npm install

# Install Python dependencies (for resume parsing)
pip install -r requirements.txt
# OR if using uv:
uv sync
```

## Step 5: Database Schema Setup

```bash
# Push database schema (creates all tables)
npm run db:push
```

## Step 6: Start Local Development

```bash
# Start the development server
npm run dev
```

The application will be available at: `http://localhost:5000`

## Local Development Features

### Hot Reload
- Frontend changes update automatically
- Backend changes restart the server
- Database schema changes can be pushed with `npm run db:push`

### File Uploads
- Files are stored in memory during development
- No external file storage service needed
- Production deployments should use cloud storage

### AI Services
- OpenAI for resume parsing and analysis
- Gemini for career planning and coaching
- Both services work the same locally as in production

## Package.json Scripts

The following scripts work locally:

```json
{
  "dev": "NODE_ENV=development tsx server/index.ts",
  "build": "vite build",
  "start": "node dist/server/index.js",
  "db:push": "drizzle-kit push",
  "db:studio": "drizzle-kit studio"
}
```

## Troubleshooting Local Setup

### Database Connection Issues
```bash
# Test database connection
npm run db:studio
# Opens Drizzle Studio at http://localhost:4983
```

### Port Already in Use
```bash
# Change port in .env file
PORT=3000

# Or kill existing process
lsof -ti:5000 | xargs kill -9
```

### Missing Dependencies
```bash
# Clear cache and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Python Dependencies (for parsing)
```bash
# If you get Python import errors
pip install spacy nltk pandas scikit-learn
python -m spacy download en_core_web_sm
```

## Production Build (for deployment)

```bash
# Build for production
npm run build

# Start production server
npm start
```

## Key Differences from Replit

1. **No Replit Auth**: Remove authentication or implement your own
2. **Local Database**: Use local PostgreSQL instead of Replit's managed database
3. **File Storage**: Consider cloud storage (AWS S3, Cloudinary) for production
4. **Environment Variables**: Manage through `.env` file instead of Replit Secrets

## Optional: Remove Replit Authentication

If you want to remove Replit authentication and make it public:

```typescript
// In server/routes.ts, remove isAuthenticated middleware:
app.get('/api/resume/:id', async (req, res) => {
  // Remove isAuthenticated middleware
  // Your route logic here
});
```

## Development vs Production

**Development (Local):**
- Uses in-memory storage for files
- Hot reload enabled
- Debug logging active
- CORS enabled for localhost

**Production:**
- Persistent file storage
- Optimized builds
- Production logging
- Proper CORS configuration

Your Mithra Resumes project is now ready for local development with no Replit dependencies!