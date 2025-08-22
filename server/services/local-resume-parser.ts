import { type ResumeSnapshot } from "@shared/schema";
import { createHash } from "crypto";
import * as mammoth from "mammoth";
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini AI for parsing
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// Local-friendly resume parser - no Python dependencies
export async function parseResumeFileLocal(buffer: Buffer, filename: string): Promise<{ snapshot: ResumeSnapshot, hash: string }> {
  const hash = createHash('sha256').update(buffer).digest('hex');
  
  console.log(`🔍 Starting local resume parsing for: ${filename}`);
  
  try {
    // Extract text from file
    let text = '';
    
    if (filename.toLowerCase().endsWith('.pdf')) {
      console.log('📄 Processing PDF file...');
      text = await extractPdfTextLocal(buffer);
    } else if (filename.toLowerCase().endsWith('.docx')) {
      console.log('📝 Processing DOCX file...');
      const result = await mammoth.extractRawText({ buffer });
      text = result.value;
    } else {
      throw new Error('Unsupported file format. Please upload PDF or DOCX files.');
    }

    console.log(`📝 Extracted ${text.length} characters of text`);
    
    if (!text || text.length < 50) {
      throw new Error('Could not extract meaningful text from the resume');
    }

    // Parse with AI
    const snapshot = await parseWithLocalAI(text, filename);
    
    console.log('✅ Local parsing completed successfully');
    console.log(`📊 Found: ${snapshot.experience.length} experiences, ${snapshot.education.length} education entries, ${snapshot.skills.technical?.length || 0} technical skills`);
    
    return { snapshot, hash };
    
  } catch (error) {
    console.error('❌ Local parsing failed:', error);
    throw new Error(`Resume parsing failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

// Extract text from PDF using AI (no external dependencies)
async function extractPdfTextLocal(buffer: Buffer): Promise<string> {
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
        "Extract ALL text content from this PDF resume. Preserve formatting, line breaks, and section structure. Return only the raw text content."
      ],
    });

    return response.text || "Could not extract text from PDF";
  } catch (error) {
    console.error('PDF text extraction failed:', error);
    throw new Error('Failed to extract text from PDF');
  }
}

// AI-powered parsing optimized for local development
async function parseWithLocalAI(text: string, filename: string): Promise<ResumeSnapshot> {
  try {
    console.log('🤖 Using AI to parse resume content...');
    
    const prompt = `RESUME PARSING - Extract information from this resume and return structured JSON data.

CRITICAL INSTRUCTIONS:
1. Extract ALL information accurately
2. Look for work experience including internships, training, projects
3. Find ALL technical skills, programming languages, tools
4. Identify education details including degree and institution
5. Extract contact information properly

Resume Text:
${text}

Return JSON in this EXACT format:
{
  "basic_info": {
    "name": "Full Name",
    "email": "email@domain.com",
    "phone": "phone number",
    "location": "city, state",
    "linkedin": "linkedin profile URL",
    "github": "github profile URL",
    "website": "personal website URL"
  },
  "skills": {
    "technical": ["programming languages", "frameworks", "tools"],
    "soft": ["soft skills"],
    "languages": ["spoken languages"],
    "certifications": ["certifications"]
  },
  "experience": [
    {
      "title": "Job Title/Role",
      "company": "Company Name",
      "location": "City, State",
      "duration": "Start Date - End Date",
      "description": ["bullet point 1", "bullet point 2"],
      "technologies": ["tech1", "tech2"]
    }
  ],
  "education": [
    {
      "degree": "Degree Name",
      "institution": "University/College Name", 
      "graduation_date": "Graduation Date",
      "gpa": "GPA if mentioned",
      "relevant_coursework": ["course1", "course2"]
    }
  ],
  "projects": [
    {
      "title": "Project Name",
      "description": "Project description",
      "technologies": ["tech1", "tech2"],
      "links": ["project links"]
    }
  ]
}

EXTRACTION RULES:
- Include ALL work experience (internships, training, projects)
- Extract ALL technical skills mentioned
- Find education info even if scattered in text
- Include contact details found anywhere in resume
- If information is missing, use empty arrays or empty strings`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            basic_info: {
              type: "object",
              properties: {
                name: { type: "string" },
                email: { type: "string" },
                phone: { type: "string" },
                location: { type: "string" },
                linkedin: { type: "string" },
                github: { type: "string" },
                website: { type: "string" }
              }
            },
            skills: {
              type: "object",
              properties: {
                technical: { type: "array", items: { type: "string" } },
                soft: { type: "array", items: { type: "string" } },
                languages: { type: "array", items: { type: "string" } },
                certifications: { type: "array", items: { type: "string" } }
              }
            },
            experience: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  company: { type: "string" },
                  location: { type: "string" },
                  duration: { type: "string" },
                  description: { type: "array", items: { type: "string" } },
                  technologies: { type: "array", items: { type: "string" } }
                }
              }
            },
            education: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  degree: { type: "string" },
                  institution: { type: "string" },
                  graduation_date: { type: "string" },
                  gpa: { type: "string" },
                  relevant_coursework: { type: "array", items: { type: "string" } }
                }
              }
            },
            projects: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  description: { type: "string" },
                  technologies: { type: "array", items: { type: "string" } },
                  links: { type: "array", items: { type: "string" } }
                }
              }
            }
          }
        }
      },
      contents: prompt,
    });

    const parsedData = JSON.parse(response.text || "{}");
    
    // Convert to ResumeSnapshot format
    const snapshot: ResumeSnapshot = {
      basic_info: {
        name: parsedData.basic_info?.name || "",
        email: parsedData.basic_info?.email || "",
        phone: parsedData.basic_info?.phone || "",
        location: parsedData.basic_info?.location || "",
        linkedin: parsedData.basic_info?.linkedin || "",
        github: parsedData.basic_info?.github || "",
        website: parsedData.basic_info?.website || "",
      },
      skills: {
        technical: parsedData.skills?.technical || [],
        soft: parsedData.skills?.soft || [],
        languages: parsedData.skills?.languages || [],
        certifications: parsedData.skills?.certifications || []
      },
      experience: parsedData.experience || [],
      education: parsedData.education || [],
      projects: parsedData.projects || []
    };

    console.log('✅ AI parsing completed successfully');
    return snapshot;

  } catch (error) {
    console.error('AI parsing failed:', error);
    return createFallbackSnapshot(text);
  }
}

// Simple fallback parsing for when AI fails
function createFallbackSnapshot(text: string): ResumeSnapshot {
  console.log('🔄 Using fallback parsing...');
  
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
  
  // Extract basic info with regex
  const emailMatch = text.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const phoneMatch = text.match(/[\+]?[1-9]?[\d\s\-\(\)]{7,15}/);
  
  // Find name (likely in first few lines)
  const name = lines.slice(0, 3).find(line => 
    line.length > 2 && line.length < 50 && 
    /^[A-Za-z\s\.]+$/.test(line) && 
    !line.includes('@') && !line.includes('http')
  ) || "";

  return {
    basic_info: {
      name,
      email: emailMatch?.[0] || "",
      phone: phoneMatch?.[0] || "",
      location: "",
      linkedin: "",
      github: "",
      website: "",
    },
    skills: {
      technical: [],
      soft: [],
      languages: [],
      certifications: []
    },
    experience: [],
    education: [],
    projects: []
  };
}