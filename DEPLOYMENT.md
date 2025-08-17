# Deployment Guide for Mithra Resumes

## Quick Integration into Your GitHub Repository

### Option 1: Add as a New Directory (Recommended)
```bash
# In your existing GitHub repo
mkdir mithra-resumes
cd mithra-resumes

# Copy all files from this Replit project
# (Use the file copy method below)

git add .
git commit -m "Add Mithra Resumes - AI-powered career platform"
git push origin main
```

### Option 2: Merge into Existing Project
```bash
# Copy specific directories
cp -r client/ your-existing-project/
cp -r server/ your-existing-project/
cp -r shared/ your-existing-project/

# Merge package.json dependencies
# Copy necessary scripts and dependencies
```

## Files to Copy from Replit

### Essential Project Files
```
├── client/                 # React frontend (entire directory)
├── server/                 # Express backend (entire directory)  
├── shared/                 # Shared schemas (entire directory)
├── package.json            # Dependencies and scripts
├── package-lock.json       # Locked dependencies
├── tsconfig.json          # TypeScript configuration
├── vite.config.ts         # Vite configuration
├── tailwind.config.ts     # Tailwind CSS configuration
├── components.json        # shadcn/ui configuration
├── postcss.config.js      # PostCSS configuration
├── drizzle.config.ts      # Database configuration
├── README.md              # Project documentation
├── .gitignore             # Git ignore rules
├── .env.example           # Environment template
└── DEPLOYMENT.md          # This deployment guide
```

### Python Dependencies (if using parsing services)
```
├── pyproject.toml         # Python dependencies
├── uv.lock               # Python lock file
```

## Environment Setup

### Required Environment Variables
Create a `.env` file in your GitHub repo with:

```bash
# Database
DATABASE_URL=your_neon_or_postgresql_url

# AI Services
OPENAI_API_KEY=your_openai_key
GEMINI_API_KEY=your_gemini_key

# Session
SESSION_SECRET=your_secure_random_string

# Optional: Replit Auth (if using)
REPL_ID=your_repl_id
REPLIT_DOMAINS=your_domain
```

## Deployment Options

### 1. Vercel Deployment
```bash
npm install -g vercel
vercel --prod
```

### 2. Netlify Deployment
```bash
# Build command: npm run build
# Publish directory: dist
# Environment variables: Set in Netlify dashboard
```

### 3. Railway Deployment
```bash
# Connect GitHub repo to Railway
# Set environment variables
# Deploy automatically on push
```

### 4. Heroku Deployment
```bash
# Create Procfile
echo "web: npm start" > Procfile

# Deploy to Heroku
heroku create your-app-name
git push heroku main
```

## Database Setup

### Option 1: Neon Database (Recommended)
1. Create account at [neon.tech](https://neon.tech)
2. Create new project
3. Copy connection string to `DATABASE_URL`
4. Run `npm run db:push` to create tables

### Option 2: Supabase
1. Create project at [supabase.com](https://supabase.com)
2. Get PostgreSQL connection string
3. Set as `DATABASE_URL`
4. Run migrations

### Option 3: Local PostgreSQL
```bash
# Install PostgreSQL
brew install postgresql  # macOS
sudo apt install postgresql  # Ubuntu

# Create database
createdb mithra_resumes
npm run db:push
```

## Production Optimizations

### Security Checklist
- [ ] Set strong `SESSION_SECRET`
- [ ] Use environment variables for all secrets
- [ ] Enable HTTPS in production
- [ ] Configure CORS properly
- [ ] Set up rate limiting

### Performance Optimizations
- [ ] Enable gzip compression
- [ ] Set up CDN for static assets
- [ ] Configure database connection pooling
- [ ] Implement caching for AI responses
- [ ] Set up monitoring and logging

## File Copy Script

Create this script to copy files from Replit to your GitHub repo:

```bash
#!/bin/bash
# copy-from-replit.sh

echo "Copying Mithra Resumes from Replit..."

# Essential directories
cp -r client/ $1/
cp -r server/ $1/
cp -r shared/ $1/

# Configuration files
cp package.json $1/
cp package-lock.json $1/
cp tsconfig.json $1/
cp vite.config.ts $1/
cp tailwind.config.ts $1/
cp components.json $1/
cp postcss.config.js $1/
cp drizzle.config.ts $1/

# Documentation
cp README.md $1/
cp DEPLOYMENT.md $1/
cp .env.example $1/
cp .gitignore $1/

# Python files (if needed)
cp pyproject.toml $1/
cp uv.lock $1/

echo "Files copied to $1/"
echo "Next steps:"
echo "1. cd $1"
echo "2. npm install"
echo "3. Set up .env file"
echo "4. npm run db:push"
echo "5. npm run dev"
```

Usage:
```bash
chmod +x copy-from-replit.sh
./copy-from-replit.sh /path/to/your/github/repo
```

## GitHub Actions CI/CD

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy Mithra Resumes

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Build application
      run: npm run build
      env:
        DATABASE_URL: ${{ secrets.DATABASE_URL }}
        OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
        GEMINI_API_KEY: ${{ secrets.GEMINI_API_KEY }}
    
    - name: Deploy to production
      run: npm run deploy
      env:
        DATABASE_URL: ${{ secrets.DATABASE_URL }}
        SESSION_SECRET: ${{ secrets.SESSION_SECRET }}
```

## Support

For issues during deployment:
1. Check environment variables are set correctly
2. Ensure database is accessible
3. Verify API keys are valid
4. Check logs for specific errors

The application is designed to work seamlessly across different hosting platforms with minimal configuration changes.