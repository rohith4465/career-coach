import { type ResumeSnapshot } from "@shared/schema";
import { createHash } from "crypto";
import * as mammoth from "mammoth";
import { GoogleGenAI } from "@google/genai";

// Initialize Gemini AI for PDF text extraction fallback
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

// AI-powered text extraction as fallback for problematic PDFs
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
        "Extract all text content from this PDF resume. Return only the raw text, no formatting or analysis."
      ],
    });

    return response.text || "Could not extract text from PDF";
  } catch (aiError) {
    console.error(`AI text extraction failed for ${filename}:`, aiError);
    // Final fallback: try to extract readable portions from buffer
    const text = buffer.toString('utf-8');
    const readableText = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/g, ' ')
                            .replace(/\s+/g, ' ')
                            .trim();
    return readableText.substring(0, 3000);
  }
}

// Simplified parser - in production would use libraries like pdf-parse, mammoth
export async function parseResumeFile(buffer: Buffer, filename: string): Promise<{ snapshot: ResumeSnapshot; hash: string }> {
  // Generate file hash for caching
  const hash = createHash('sha256').update(buffer).digest('hex');
  
  // Extract text from PDF/DOCX files
  const text = await extractTextFromBuffer(buffer, filename);
  
  // Parse structured data from text
  const snapshot = parseStructuredData(text);
  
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
          return data.text;
        }
      } catch (pdfError) {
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
  // Simplified parsing logic
  // In production, use NLP libraries or regex patterns
  
  const emailMatch = text.match(/[\w\.-]+@[\w\.-]+\.\w+/);
  const phoneMatch = text.match(/(?:Mobile:|Phone:|Tel:)?\s*[\+]?[1-9]?[\d\s\-\(\)]{10,14}/);
  
  // Extract sections using basic heuristics
  const sections = extractSections(text);
  
  return {
    name: extractName(text) || "Name not found",
    email: emailMatch?.[0] || "",
    phone: phoneMatch?.[0] || "",
    links: extractLinks(text),
    education: extractEducation(sections.education || ""),
    experience: extractExperience(sections.experience || ""),
    skills: extractSkills(sections.skills || ""),
    warnings: generateWarnings(text, sections)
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

function extractName(text: string): string | null {
  // Look for name at the beginning of the document
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  
  // Check first few lines for a name pattern
  for (let i = 0; i < Math.min(3, lines.length); i++) {
    const line = lines[i].trim();
    
    // Skip empty lines or lines with common non-name patterns
    if (!line || line.includes('@') || line.includes('http') || 
        line.includes('PDF') || line.length > 60 || line.length < 3) {
      continue;
    }
    
    // Check if it looks like a name (2-4 words, first letters capitalized)
    const words = line.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && 
        words.every(word => word.match(/^[A-Z][a-z]+$/))) {
      return line;
    }
  }
  
  return null;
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
  
  let currentEntry: any = {};
  
  for (const line of lines) {
    const trimmed = line.trim();
    
    // Look for degree patterns
    const degreePatterns = [
      /(?:bachelor|master|phd|b\.?tech|b\.?e|m\.?tech|m\.?e|mba|llb|b\.?sc|m\.?sc|b\.?com|m\.?com|b\.?a|m\.?a)/i,
      /(?:computer science|electrical|mechanical|civil|software|information technology|cse|ece|eee)/i
    ];
    
    // Look for year patterns
    const yearPattern = /(?:19|20)\d{2}(?:\s*[-–]\s*(?:19|20)\d{2}|present|current)?/;
    
    if (degreePatterns.some(pattern => pattern.test(trimmed))) {
      if (currentEntry.degree) {
        education.push(currentEntry);
        currentEntry = {};
      }
      currentEntry.degree = trimmed;
    } else if (yearPattern.test(trimmed) && !currentEntry.years) {
      currentEntry.years = trimmed.match(yearPattern)?.[0] || "";
    } else if (trimmed.length > 5 && !currentEntry.institute && 
               !trimmed.match(/^[A-Z]{2,4}$/) && // Skip acronyms
               !trimmed.match(/^\d+\.?\d*$/)) { // Skip numbers
      currentEntry.institute = trimmed;
    }
  }
  
  if (currentEntry.degree) {
    education.push(currentEntry);
  }
  
  // Fallback: create basic entry if nothing found but text exists
  if (education.length === 0 && text.trim().length > 0) {
    const firstLine = lines[0]?.trim();
    if (firstLine && firstLine.length > 5) {
      education.push({
        degree: firstLine,
        institute: lines[1]?.trim() || "Institution not specified",
        years: "Years not specified"
      });
    }
  }
  
  return education.map(edu => ({
    degree: edu.degree || "Degree not specified",
    institute: edu.institute || "Institution not specified", 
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
  // Find the technical skills section
  const skillsMatch = text.match(/(?:Technical\s+Skills|Programming\s+Languages)([\s\S]*?)(?:Project|Education|Experience|$)/i);
  const skillsText = skillsMatch ? skillsMatch[1] : text;
  
  const allSkills = skillsText.split(/[,\n:]/).map(skill => skill.trim()).filter(skill => skill.length > 1);
  
  const technicalKeywords = ['python', 'javascript', 'react', 'node', 'sql', 'java', 'c++', 'html', 'css', 'pytorch', 'tensorflow', 'php', 'c', 'r', 'd3'];
  const toolKeywords = ['docker', 'kubernetes', 'aws', 'gcp', 'git', 'jenkins', 'spark', 'hadoop', 'mongodb', 'gradio', 'django', 'streamlit', 'fastapi', 'langchain', 'selenium', 'latex', 'opencv', 'nltk', 'scikit-learn', 'keras', 'faiss'];
  const softKeywords = ['machine learning', 'deep learning', 'nlp', 'natural language processing', 'data science', 'big data', 'leadership', 'communication', 'teamwork', 'problem', 'analytical'];
  
  const technical = allSkills.filter(skill => 
    technicalKeywords.some(keyword => skill.toLowerCase().includes(keyword.toLowerCase()))
  );
  
  const tools = allSkills.filter(skill => 
    toolKeywords.some(keyword => skill.toLowerCase().includes(keyword.toLowerCase())) &&
    !technical.some(tech => tech.toLowerCase() === skill.toLowerCase())
  );
  
  const soft = allSkills.filter(skill => 
    softKeywords.some(keyword => skill.toLowerCase().includes(keyword.toLowerCase())) &&
    !technical.some(tech => tech.toLowerCase() === skill.toLowerCase()) &&
    !tools.some(tool => tool.toLowerCase() === skill.toLowerCase())
  );
  
  return { technical, soft, tools };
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
