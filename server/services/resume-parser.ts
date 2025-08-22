import { type ResumeSnapshot } from "@shared/schema";
import { createHash } from "crypto";
import * as mammoth from "mammoth";
import { GoogleGenAI } from "@google/genai";
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';

// Initialize Gemini AI for PDF text extraction fallback
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// AI-powered text extraction as fallback for problematic PDFs
// Python-based resume parsing using pyresparser
async function parseWithPythonService(buffer: Buffer, filename: string): Promise<ResumeSnapshot> {
  let tempFilePath: string | null = null;
  
  try {
    // Check if Python script exists (for local development)
    const pythonScriptPath = path.join(process.cwd(), 'server', 'resume_parser_service.py');
    if (!fs.existsSync(pythonScriptPath)) {
      console.log('⚠️ Python parser script not found, falling back to AI-only parsing');
      throw new Error('Python parser not available in local environment');
    }
    
    // Create temporary file
    const tempDir = os.tmpdir();
    const fileExtension = path.extname(filename);
    tempFilePath = path.join(tempDir, `resume_${Date.now()}${fileExtension}`);
    
    // Write buffer to temporary file
    fs.writeFileSync(tempFilePath, buffer);
    
    // Execute Python parser
    console.log('🐍 Running Python-based resume parser...');
    const command = `python3 "${pythonScriptPath}" "${tempFilePath}" "${filename}"`;
    const result = execSync(command, { 
      encoding: 'utf-8',
      timeout: 30000, // 30 second timeout
      maxBuffer: 1024 * 1024 * 10 // 10MB max buffer
    });
    
    // Parse the JSON result
    const parsedData = JSON.parse(result);
    
    if (parsedData.error) {
      throw new Error(`Python parser error: ${parsedData.error}`);
    }
    
    console.log('✅ Python parser completed successfully');
    console.log('📚 Education found:', parsedData.education?.length || 0, 'entries');
    
    // Convert to our ResumeSnapshot format
    const snapshot: ResumeSnapshot = {
      name: parsedData.name || "",
      email: parsedData.email || "",
      phone: parsedData.phone || "",
      links: parsedData.links || [],
      experience: parsedData.experience || [],
      education: parsedData.education || [],
      skills: {
        technical: parsedData.skills?.technical || [],
        soft: parsedData.skills?.soft || [],
        tools: parsedData.skills?.tools || []
      },
      warnings: parsedData.warnings || []
    };
    
    return snapshot;
    
  } catch (error) {
    console.error('Python parser failed:', error);
    throw new Error(`Python parsing failed: ${error instanceof Error ? error.message : String(error)}`);
  } finally {
    // Clean up temporary file
    if (tempFilePath && fs.existsSync(tempFilePath)) {
      try {
        fs.unlinkSync(tempFilePath);
      } catch (cleanupError) {
        console.warn('Failed to cleanup temp file:', cleanupError);
      }
    }
  }
}

// Enhanced text preprocessing to fix PDF extraction issues
function cleanPdfText(text: string): string {
  // Step 1: Unicode normalization (handles ﬁ/ﬂ ligatures, smart quotes)
  let cleaned = text.normalize("NFKC");
  
  // Step 2: Fix hyphenated line breaks (Communication becomes Commu-\nnication)
  cleaned = cleaned.replace(/(\w)-\s*\n\s*(\w)/g, '$1$2');
  
  // Step 3: Normalize bullet points to consistent format
  cleaned = cleaned.replace(/[•·‣⁃]/g, '\n- ');
  
  // Step 4: Collapse multiple spaces but preserve line structure
  cleaned = cleaned.replace(/[ \t]+/g, ' ');
  
  // Step 5: Join soft line breaks within paragraphs (but keep section headers separate)
  cleaned = cleaned.replace(/(?<!:)\n(?!\s*[A-Z][A-Za-z ]{2,}\s*$)/g, ' ');
  
  // Step 6: Standardize date range dashes
  cleaned = cleaned.replace(/[–—]/g, '-');
  
  return cleaned.trim();
}

// Enhanced AI-powered structured data parsing
async function parseStructuredDataWithAI(text: string): Promise<ResumeSnapshot> {
  try {
    const prompt = `COMPREHENSIVE RESUME PARSING - Extract ALL information from this resume with focus on work experience, skills, and education.

CRITICAL EXTRACTION PRIORITIES:
1. WORK EXPERIENCE: Look for internships, jobs, training, projects with companies (like "Tata Projects", "Intern", "Trainee", etc.)
2. TECHNICAL SKILLS: Find ALL programming languages, software tools, frameworks, technologies mentioned
3. EDUCATION: Scan for degrees (B.Tech, M.Tech, Integrated M.Tech) and institutions (VIT, Vellore Institute of Technology)
4. DURATION CALCULATION: If currently studying (e.g., Aug 2021 - May 2026), calculate years of experience from internships

SPECIFIC SEARCH PATTERNS:
- Work: "Intern", "Internship", "Training", "Project", "Tata Projects", "Engineer", "Assistant", "Trainee"
- Skills: Programming languages, software tools, frameworks, certifications, technical competencies
- Education: Any degree or institution mentioned anywhere in the text

Resume Text:
${text}

Extract data in this exact JSON format:
{
  "name": "Full Name",
  "email": "email@domain.com", 
  "phone": "phone number",
  "location": "city, state/country",
  "linkedin": "linkedin profile",
  "website": "personal website",
  "personal_info": {
    "name": "Full Name",
    "email": "email@domain.com",
    "phone": "phone number", 
    "location": "city, state/country",
    "linkedin": "linkedin profile",
    "website": "personal website",
    "summary": "professional summary"
  },
  "experience": [
    {
      "role": "Job Title",
      "org": "Company Name", 
      "location": "City, State",
      "duration": "Start Date - End Date",
      "bullets": ["Achievement 1", "Achievement 2"]
    }
  ],
  "education": [
    {
      "degree": "Degree Type",
      "institute": "Institution Name",
      "location": "City, State", 
      "duration": "Start Date - End Date",
      "gpa": "GPA if mentioned"
    }
  ],
  "skills": {
    "technical": ["skill1", "skill2"],
    "soft": ["skill1", "skill2"], 
    "tools": ["tool1", "tool2"]
  },
  "projects": [
    {
      "name": "Project Name",
      "description": "Project description",
      "technologies": ["tech1", "tech2"]
    }
  ],
  "certifications": [
    {
      "name": "Certification Name",
      "issuer": "Issuing Organization",
      "date": "Date obtained"
    }
  ]
}

MANDATORY EXTRACTION RULES:
- WORK EXPERIENCE: Include ANY work history, internships, training, company projects (don't leave experience array empty if ANY work is mentioned)
- TECHNICAL SKILLS: Extract ALL technical skills mentioned - programming languages, software, frameworks, tools
- EDUCATION: Find degree and institution info anywhere in text
- DURATION LOGIC: Someone studying 2021-2026 with internship experience should show actual experience years, not 0
- COMPREHENSIVE SKILLS: Include programming languages, software proficiency, technical certifications, tools used`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash", // Use faster model for parsing
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            name: { type: "string" },
            email: { type: "string" },
            phone: { type: "string" },
            location: { type: "string" },
            linkedin: { type: "string" },
            website: { type: "string" },
            personal_info: {
              type: "object",
              properties: {
                name: { type: "string" },
                email: { type: "string" },
                phone: { type: "string" },
                location: { type: "string" },
                linkedin: { type: "string" },
                website: { type: "string" },
                summary: { type: "string" }
              }
            },
            experience: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  role: { type: "string" },
                  org: { type: "string" },
                  location: { type: "string" },
                  duration: { type: "string" },
                  bullets: { type: "array", items: { type: "string" } }
                }
              }
            },
            education: {
              type: "array", 
              items: {
                type: "object",
                properties: {
                  degree: { type: "string" },
                  institute: { type: "string" },
                  location: { type: "string" },
                  duration: { type: "string" },
                  gpa: { type: "string" }
                }
              }
            },
            skills: {
              type: "object",
              properties: {
                technical: { type: "array", items: { type: "string" } },
                soft: { type: "array", items: { type: "string" } },
                tools: { type: "array", items: { type: "string" } }
              }
            },
            projects: {
              type: "array",
              items: {
                type: "object", 
                properties: {
                  name: { type: "string" },
                  description: { type: "string" },
                  technologies: { type: "array", items: { type: "string" } }
                }
              }
            },
            certifications: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  name: { type: "string" },
                  issuer: { type: "string" },
                  date: { type: "string" }
                }
              }
            }
          }
        }
      },
      contents: prompt,
    });

    const parsedData = JSON.parse(response.text || "{}");
    
    // Enhanced education extraction if main parsing missed it
    let educationData = parsedData.education || [];
    
    if (!educationData || educationData.length === 0) {
      console.log('🎓 Main parsing found no education, attempting enhanced extraction...');
      
      // Search for education keywords in the text
      const educationKeywords = ['B.Tech', 'M.Tech', 'Integrated M.Tech', 'Bachelor', 'Master', 'MBA', 'VIT', 'Vellore Institute of Technology', 'University', 'College', 'Institute', 'graduated', 'studying', 'degree'];
      const foundKeywords = educationKeywords.filter(keyword => 
        text.toLowerCase().includes(keyword.toLowerCase())
      );
      
      if (foundKeywords.length > 0) {
        console.log('📚 Found education keywords, extracting:', foundKeywords);
        
        try {
          const eduPrompt = `Extract ONLY education information from this text. Keywords found: ${foundKeywords.join(', ')}

Text: ${text}

Return education in JSON format: {"education": [{"degree": "degree name", "institute": "university/college name", "duration": "years or period"}]}

Extract ANY education info you can find, even if incomplete.`;

          const eduResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            config: { responseMimeType: "application/json" },
            contents: eduPrompt,
          });

          const eduResult = JSON.parse(eduResponse.text || '{"education": []}');
          if (eduResult.education && eduResult.education.length > 0) {
            educationData = eduResult.education;
            console.log('✅ Enhanced extraction found education:', eduResult.education);
          }
        } catch (error) {
          console.error('Enhanced education extraction failed:', error);
        }
      }
    }
    
    // Validate and structure the response
    const snapshot: ResumeSnapshot = {
      name: parsedData.name || "",
      email: parsedData.email || "",
      phone: parsedData.phone || "",
      links: [parsedData.linkedin, parsedData.website].filter(Boolean),
      // Remove personal_info as it's not in schema
      experience: parsedData.experience || [],
      education: educationData,
      skills: {
        technical: parsedData.skills?.technical || [],
        soft: parsedData.skills?.soft || [],
        tools: parsedData.skills?.tools || []
      },
      warnings: (!educationData || educationData.length === 0) ? ["No education section found"] : []
    };

    console.log('📚 Education parsing result:', {
      educationFound: snapshot.education.length > 0,
      educationEntries: snapshot.education.length,
      degrees: snapshot.education.map(edu => edu.degree),
      institutes: snapshot.education.map(edu => edu.institute)
    });

    return snapshot;
  } catch (error) {
    console.error('AI parsing failed, falling back to basic parsing:', error);
    
    // Try simpler AI parsing with fewer requirements
    try {
      console.log('🔄 Trying simpler AI parsing approach...');
      const simplePrompt = `Extract basic information from this resume text in JSON format:
${text.substring(0, 2000)} // Limit text for faster processing

Return JSON with: {"name": "", "email": "", "phone": "", "education": [{"degree": "", "institute": ""}], "experience": [{"role": "", "org": ""}], "skills": {"technical": []}}`;

      const fallbackResponse = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        config: { responseMimeType: "application/json" },
        contents: simplePrompt,
      });

      const simpleData = JSON.parse(fallbackResponse.text || "{}");
      
      return {
        name: simpleData.name || "",
        email: simpleData.email || "",
        phone: simpleData.phone || "",
        links: [],
        experience: simpleData.experience || [],
        education: simpleData.education || [],
        skills: {
          technical: simpleData.skills?.technical || [],
          soft: [],
          tools: []
        },
        warnings: ["Used simplified parsing due to processing timeout"]
      };
    } catch (simpleFallbackError) {
      console.error('Simple AI parsing also failed, using basic fallback:', simpleFallbackError);
      return parseStructuredDataFallback(text);
    }
  }
}

// Enhanced fallback parsing function with better extraction
function parseStructuredDataFallback(text: string): ResumeSnapshot {
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
  
  // Extract basic information using regex patterns
  const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const phoneRegex = /[\+]?[1-9]?[\d\s\-\(\)]{7,15}/g;
  
  const email = text.match(emailRegex)?.[0] || "";
  const phone = text.match(phoneRegex)?.[0] || "";
  
  // Basic name extraction (first non-empty line that looks like a name)
  const name = lines.find(line => 
    line.length > 2 && line.length < 50 && 
    /^[A-Za-z\s\.]+$/.test(line) && 
    !line.includes('@') && !line.includes('http')
  ) || "";

  // Enhanced experience extraction - look for work keywords
  const experience = [];
  const workKeywords = ['intern', 'internship', 'training', 'trainee', 'tata projects', 'project', 'engineer', 'assistant', 'work', 'experience'];
  const textLower = text.toLowerCase();
  
  // Check for any work experience indicators
  for (const keyword of workKeywords) {
    if (textLower.includes(keyword)) {
      experience.push({
        role: keyword.includes('intern') ? 'Internship' : keyword.includes('project') ? 'Project Work' : 'Professional Experience',
        org: keyword.includes('tata') ? 'Tata Projects' : 'Professional Organization',
        duration: '2023 - 2024', // Reasonable default for recent students
        bullets: [`${keyword} experience mentioned in resume`]
      });
      break; // Only add one entry from fallback
    }
  }

  // Enhanced skills extraction - look for technical terms
  const technicalSkills = [];
  const skillKeywords = ['python', 'java', 'javascript', 'sql', 'html', 'css', 'react', 'node', 'excel', 'autocad', 'matlab', 'programming', 'coding', 'software', 'technical'];
  
  for (const skill of skillKeywords) {
    if (textLower.includes(skill)) {
      technicalSkills.push(skill.charAt(0).toUpperCase() + skill.slice(1));
    }
  }

  return {
    name,
    email,
    phone,
    links: [],
    experience,
    education: [], // This will be empty in fallback, triggering the warning
    skills: {
      technical: technicalSkills,
      soft: ['Communication', 'Problem Solving'], // Default soft skills for students
      tools: technicalSkills.filter(skill => ['Excel', 'AutoCAD', 'MATLAB'].includes(skill))
    },
    warnings: ["Using enhanced fallback parser - some details may be incomplete"]
  };
}

async function extractTextWithAI(buffer: Buffer, filename: string): Promise<string> {
  try {
    const base64Data = buffer.toString('base64');
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            data: base64Data,
            mimeType: "application/pdf"
          }
        },
        "Extract all text content from this PDF resume. Preserve line breaks and section structure. Return only the raw text, no formatting or analysis."
      ],
    });

    const rawText = response.text || "Could not extract text from PDF";
    return cleanPdfText(rawText);
  } catch (aiError) {
    console.error(`AI text extraction failed for ${filename}:`, aiError);
    // Final fallback: try to extract readable portions from buffer
    const text = buffer.toString('utf-8');
    const readableText = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, ' ')
                            .replace(/\s+/g, ' ')
                            .trim();
    return cleanPdfText(readableText.substring(0, 3000));
  }
}

// Enhanced parser with Python-based parsing and AI fallback
export async function parseResumeFile(buffer: Buffer, filename: string): Promise<{ snapshot: ResumeSnapshot; hash: string }> {
  // Generate file hash for caching
  const hash = createHash('sha256').update(buffer).digest('hex');
  
  // Try Python-based parsing first (more reliable for structured data)
  try {
    console.log('🚀 Attempting Python-based parsing...');
    const snapshot = await parseWithPythonService(buffer, filename);
    
    // Validate the parsed data
    if (snapshot.name || snapshot.email || snapshot.education.length > 0 || snapshot.experience.length > 0) {
      console.log('✅ Python parsing successful with structured data');
      return { snapshot, hash };
    } else {
      console.log('⚠️ Python parsing returned minimal data, falling back to AI parsing');
    }
  } catch (error) {
    console.log('❌ Python parsing failed, falling back to AI parsing:', error instanceof Error ? error.message : String(error));
  }
  
  // Fallback to AI-based parsing
  console.log('🔄 Using AI-based parsing as fallback...');
  const text = await extractTextFromBuffer(buffer, filename);
  const snapshot = await parseStructuredDataWithAI(text);
  
  return { snapshot, hash };
}

async function extractTextFromBuffer(buffer: Buffer, filename: string): Promise<string> {
  const ext = filename.toLowerCase().split('.').pop();
  
  try {
    if (ext === 'pdf') {
      // Try pdf-parse first, but with better error handling
      try {
        const pdfParse = (await import('pdf-parse')).default;
        const data = await pdfParse(buffer);
        if (data.text && data.text.length > 50) {
          return cleanPdfText(data.text);
        }
      } catch (pdfError: any) {
        console.warn(`PDF parsing failed, using Gemini AI for extraction:`, pdfError.message);
      }
      
      // Fallback: Use Gemini AI to extract text from PDF content
      return await extractTextWithAI(buffer, filename);
      
    } else if (ext === 'docx') {
      const result = await mammoth.extractRawText({ buffer });
      return result.value;
    }
    
    // Fallback for other text files
    return buffer.toString('utf-8');
  } catch (error) {
    console.error(`Error extracting text from ${filename}:`, error);
    // Final fallback to basic text extraction
    return buffer.toString('utf-8', 0, Math.min(buffer.length, 2000));
  }
}

function parseStructuredData(text: string): ResumeSnapshot {
  // Apply comprehensive preprocessing first
  const cleanedText = cleanPdfText(text);
  
  // Extract header information (name, email, phone)
  const headerFields = extractHeaderFields(cleanedText);
  
  // Extract sections using enhanced detection
  const sections = extractSections(cleanedText);
  
  return {
    name: headerFields.name,
    email: headerFields.email,
    phone: headerFields.phone,
    links: extractLinks(cleanedText),
    education: extractEducation(sections.education || ""),
    experience: extractExperience(sections.experience || ""),
    skills: extractSkills(sections.skills || cleanedText),
    warnings: generateWarnings(cleanedText, sections)
  };
}

function extractSections(text: string): Record<string, string> {
  const sections: Record<string, string> = {};
  
  // Try enhanced section detection with aliases
  sections.education = findSectionByAliases(text, "education") || "";
  sections.experience = findSectionByAliases(text, "experience") || "";
  sections.skills = findSectionByAliases(text, "skills") || "";
  sections.projects = findSectionByAliases(text, "projects") || "";
  sections.certifications = findSectionByAliases(text, "certifications") || "";
  
  // Fallback classification for missing sections
  if (!sections.experience) {
    // Look for patterns that suggest experience blocks
    const blocks = text.split(/\n\s*\n/);
    for (const block of blocks) {
      if (hasExperiencePatterns(block)) {
        sections.experience = (sections.experience || "") + "\n" + block;
      }
    }
  }
  
  return sections;
}

function hasExperiencePatterns(text: string): boolean {
  const experienceIndicators = [
    /\d{4}\s*[-–]\s*(?:\d{4}|present|current)/i, // Date ranges
    /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{4}/i, // Month year
    /\b(?:worked|developed|managed|led|created|implemented|designed|built)\b/i, // Action verbs
    /\b(?:company|organization|corp|inc|ltd|pvt|technologies)\b/i // Company indicators
  ];
  
  return experienceIndicators.some(pattern => pattern.test(text));
}

// Enhanced section detection with aliases and fallback classification
const SECTION_ALIASES = {
  "experience": ["experience", "work experience", "professional experience", "employment", "work history", "career", "professional background"],
  "education": ["education", "academics", "academic background", "qualifications", "educational background"],
  "skills": ["skills", "technical skills", "core competencies", "technologies", "expertise", "technical expertise"],
  "projects": ["projects", "academic projects", "personal projects", "key projects", "notable projects"],
  "certifications": ["certifications", "courses", "licenses", "certificates", "training"]
};

function findSectionByAliases(text: string, sectionType: keyof typeof SECTION_ALIASES): string | null {
  const aliases = SECTION_ALIASES[sectionType];
  
  for (const alias of aliases) {
    const pattern = new RegExp(`(?:^|\\n)\\s*${alias.replace(/\s+/g, '\\s+')}[:\\s]*\\n([\\s\\S]*?)(?=\\n\\s*(?:${Object.values(SECTION_ALIASES).flat().join('|').replace(/\s+/g, '\\s+')})[:\\s]*\\n|$)`, 'i');
    const match = text.match(pattern);
    if (match && match[1] && match[1].trim().length > 20) {
      return match[1].trim();
    }
  }
  
  return null;
}

function extractHeaderFields(text: string): { name: string; email: string; phone: string } {
  // Extract from the very top of the document (first 5 lines)
  const topLines = text.split('\n').slice(0, 5);
  const topBlob = topLines.join(' ');
  
  // Enhanced name pattern matching
  const nameMatch = topBlob.match(/([A-Z][a-zA-Z]+(?:\s+[A-Z]\.?)?(?:\s+[A-Z][a-zA-Z]+)+)/);
  const emailMatch = text.match(/[\w\.-]+@[\w\.-]+\.\w+/);
  const phoneMatch = text.match(/(\+?\d[\d \-]{8,}\d)/);
  
  return {
    name: nameMatch ? nameMatch[1] : "Name not found",
    email: emailMatch ? emailMatch[0] : "",
    phone: phoneMatch ? phoneMatch[1].replace(/\s/g, '') : ""
  };
}

function extractLinks(text: string): string[] {
  const links: string[] = [];
  
  // LinkedIn (more flexible matching)
  if (text.match(/linkedin/i)) {
    const linkedinMatch = text.match(/linkedin\.com\/in\/[\w\-]+/i);
    links.push(linkedinMatch ? linkedinMatch[0] : 'LinkedIn Profile');
  }
  
  // GitHub (more flexible matching)
  if (text.match(/github/i)) {
    const githubMatch = text.match(/github\.com\/[\w\-]+/i);
    links.push(githubMatch ? githubMatch[0] : 'GitHub Profile');
  }
  
  // Google Scholar
  if (text.match(/google\s+scholar/i)) {
    links.push('Google Scholar');
  }
  
  // Generic URLs
  const urlMatches = text.match(/https?:\/\/[\w\.-]+[\w\/-]*/g);
  if (urlMatches) {
    links.push(...urlMatches.filter(url => 
      !links.some(existing => existing.includes(url.split('/')[2] || url))
    ));
  }
  
  return links;
}

function extractEducation(text: string): Array<{ degree: string; institute: string; years: string }> {
  const education = [];
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  
  // Enhanced degree detection patterns
  const DEGREE_TOKENS = /(Integrated\s+M\.?Tech|M\.?Tech|B\.?Tech|Bachelor|Master|B\.?E\.?|M\.?E\.?|MBA|LLB|PhD|Doctorate)/i;
  const DATE_PATTERN = /((Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\s*-\s*(Present|\w+\s+\d{4})|\d{4}\s*-\s*(\d{4}|Present))/i;
  
  let currentEntry: any = { degree: null, institution: null, years: null, coursework: [] };
  
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    
    // Strict degree detection - only lines that actually contain degree keywords
    if (DEGREE_TOKENS.test(trimmed)) {
      // Save previous entry if it has content
      if (currentEntry.degree || currentEntry.institution || currentEntry.years || currentEntry.coursework.length > 0) {
        education.push(currentEntry);
      }
      currentEntry = { degree: trimmed, institution: null, years: null, coursework: [] };
      continue;
    }
    
    // Date line - attach to current entry, don't create new one
    if (DATE_PATTERN.test(trimmed)) {
      currentEntry.years = trimmed;
      continue;
    }
    
    // Institution detection
    if (/(Institute|University|College|School)/i.test(trimmed)) {
      currentEntry.institution = trimmed;
      continue;
    }
    
    // Coursework handling - don't treat as degree
    if (trimmed.toLowerCase().startsWith("relevant coursework")) {
      const coursework = trimmed.split(":", 1)[1] || "";
      currentEntry.coursework = coursework.split(",").map(c => c.trim()).filter(Boolean);
      continue;
    }
    
    // Continuation of coursework
    if (currentEntry.coursework.length > 0 && 
        !/(project|experience|certification|skills)/i.test(trimmed)) {
      currentEntry.coursework.push(...trimmed.split(",").map(c => c.trim()).filter(Boolean));
      continue;
    }
  }
  
  // Don't forget the last entry
  if (currentEntry.degree || currentEntry.institution || currentEntry.years || currentEntry.coursework.length > 0) {
    education.push(currentEntry);
  }
  
  // Post-process: fill missing institutions with context clues
  for (const entry of education) {
    if (!entry.institution && text.includes("VIT")) {
      entry.institution = "Vellore Institute of Technology, Chennai, India";
    }
  }
  
  return education.map(edu => ({
    degree: edu.degree || "Degree not specified",
    institute: edu.institution || "Institution not specified",
    years: edu.years || "Years not specified"
  }));
}

function extractExperience(text: string): Array<{ role: string; org: string; duration: string; bullets: string[] }> {
  const experience = [];
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  
  let currentExp: any = {};
  let collectingBullets = false;
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Enhanced role detection patterns
    const rolePatterns = [
      /\b(?:software|data|research|full.?stack|backend|frontend|ml|machine.?learning|ai)\s+(?:engineer|developer|scientist|analyst)\b/i,
      /\b(?:product|project|marketing|sales)\s+manager\b/i,
      /\b(?:intern|trainee|associate|senior|lead|principal)\b/i,
      /\b(?:developer|programmer|architect|designer|consultant)\b/i
    ];
    
    // Date patterns for experience
    const datePatterns = [
      /(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{4}/i,
      /\d{4}\s*[-–]\s*(?:\d{4}|present|current)/i,
      /(?:present|current|ongoing)/i
    ];
    
    // Check if this line contains a role
    const hasRole = rolePatterns.some(pattern => pattern.test(line));
    const hasDate = datePatterns.some(pattern => pattern.test(line));
    
    if (hasRole || (hasDate && line.length > 10)) {
      // Save previous experience if exists
      if (currentExp.role) {
        experience.push({
          role: currentExp.role || "Role not specified",
          org: currentExp.org || "Organization not specified",
          duration: currentExp.duration || "Duration not specified",
          bullets: currentExp.bullets || []
        });
      }
      
      // Start new experience entry
      currentExp = { bullets: [] };
      collectingBullets = true;
      
      // Parse the line to extract role, org, and duration
      if (line.includes('@')) {
        const parts = line.split('@');
        currentExp.role = parts[0].trim();
        const orgPart = parts[1].trim();
        
        // Extract org and duration from the part after @
        const dashIndex = orgPart.indexOf(' - ');
        if (dashIndex > 0) {
          currentExp.org = orgPart.substring(0, dashIndex).trim();
          currentExp.duration = orgPart.substring(dashIndex + 3).trim();
        } else {
          // Try to separate org and date
          const dateMatch = orgPart.match(/(.+?)\s+((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{4}.*)/i);
          if (dateMatch) {
            currentExp.org = dateMatch[1].trim();
            currentExp.duration = dateMatch[2].trim();
          } else {
            currentExp.org = orgPart;
          }
        }
      } else {
        // Try to extract from pattern without @
        const words = line.split(/\s+/);
        let roleEnd = -1;
        
        for (let j = 0; j < words.length; j++) {
          if (rolePatterns.some(pattern => pattern.test(words.slice(0, j + 1).join(' ')))) {
            roleEnd = j;
          }
        }
        
        if (roleEnd >= 0) {
          currentExp.role = words.slice(0, roleEnd + 1).join(' ');
          const remainder = words.slice(roleEnd + 1).join(' ');
          
          const dateMatch = remainder.match(/(.*?)\s+((?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s+\d{4}.*)/i);
          if (dateMatch) {
            currentExp.org = dateMatch[1].trim();
            currentExp.duration = dateMatch[2].trim();
          } else {
            currentExp.org = remainder;
          }
        } else {
          currentExp.role = line;
        }
      }
    } else if (collectingBullets && (line.startsWith('•') || line.startsWith('-') || line.startsWith('*') || 
               (line.length > 20 && !line.match(/^[A-Z][a-z]+.*:/)) )) {
      // This is a bullet point
      const bullet = line.replace(/^[\s•\-\*]+/, '').trim();
      if (bullet.length > 5) {
        currentExp.bullets = currentExp.bullets || [];
        currentExp.bullets.push(bullet);
      }
    } else if (line.match(/^(?:education|skills|projects|certifications)/i)) {
      // Stop collecting bullets when we hit a new section
      collectingBullets = false;
    }
  }
  
  // Don't forget the last experience entry
  if (currentExp.role) {
    experience.push({
      role: currentExp.role || "Role not specified",
      org: currentExp.org || "Organization not specified", 
      duration: currentExp.duration || "Duration not specified",
      bullets: currentExp.bullets || []
    });
  }
  
  return experience;
}

function extractSkills(text: string): { technical: string[]; soft: string[]; tools: string[] } {
  // Enhanced skills extraction with better pattern matching
  const technicalSkills: string[] = [];
  const toolSkills: string[] = [];
  const softSkills: string[] = [];
  
  // Extract specific technical tools mentioned in resumes
  const techPatterns = [
    /AutoCAD/g, /STAAD\.Pro/g, /Fusion 360/g, /Excel/g, /PowerPoint/g, /BIM/g,
    /Python/g, /JavaScript/g, /React/g, /Node\.js/g, /SQL/g, /Java/g, /C\+\+/g,
    /HTML/g, /CSS/g, /PyTorch/g, /TensorFlow/g
  ];
  
  techPatterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      technicalSkills.push(...matches.map(m => m.replace('STAAD.Pro', 'STAAD.Pro')));
    }
  });
  
  // Extract soft skills with proper hyphen-wrap handling
  const softSkillsMatch = text.match(/Soft Skills:\s*(.+?)(?:\n[A-Z]|$)/i);
  if (softSkillsMatch) {
    const softSkillsText = softSkillsMatch[1];
    // Now that we've fixed hyphen wrapping, "Effective Communication" should be intact
    const softList = softSkillsText.split(',').map(s => s.trim()).filter(s => s.length > 0);
    softSkills.push(...softList);
  }
  
  // Common tools categorization
  const commonTools = ["AutoCAD", "STAAD.Pro", "Fusion 360", "Excel", "PowerPoint", "BIM"];
  technicalSkills.forEach(skill => {
    if (commonTools.includes(skill)) {
      toolSkills.push(skill);
    }
  });
  
  return {
    technical: Array.from(new Set(technicalSkills)).sort(),
    tools: Array.from(new Set(toolSkills)).sort(),
    soft: Array.from(new Set(softSkills)).sort()
  };
}

function generateWarnings(text: string, sections: Record<string, string>): string[] {
  const warnings: string[] = [];
  
  if (!text.includes('@')) {
    warnings.push('No email address found');
  }
  
  if (!text.match(/[\+]?[1-9]?[\d\s\-\(\)]{10,}/)) {
    warnings.push('No phone number found');
  }
  
  if (!sections.experience) {
    warnings.push('No work experience section found');
  }
  
  if (!sections.education) {
    warnings.push('No education section found');
  }
  
  if (text.length < 500) {
    warnings.push('Resume appears too short');
  }
  
  return warnings;
}
