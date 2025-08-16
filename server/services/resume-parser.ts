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
  
  // More comprehensive section detection
  const educationMatch = text.match(/(?:EDUCATION|Education)([\s\S]*?)(?:WORK\s+EXPERIENCE|Work\s+Experience|EXPERIENCE|Experience|TECHNICAL\s+SKILLS|Technical\s+Skills|SKILLS|Skills|PROJECT|Project|$)/i);
  const experienceMatch = text.match(/(?:WORK\s+EXPERIENCE|Work\s+Experience|EXPERIENCE|Experience)([\s\S]*?)(?:EDUCATION|Education|TECHNICAL\s+SKILLS|Technical\s+Skills|SKILLS|Skills|PROJECT|Project|$)/i);
  const skillsMatch = text.match(/(?:TECHNICAL\s+SKILLS|Technical\s+Skills|SKILLS|Skills)([\s\S]*?)(?:PROJECT|Project|EDUCATION|Education|EXPERIENCE|Experience|$)/i);
  
  if (educationMatch) sections.education = educationMatch[1];
  if (experienceMatch) sections.experience = experienceMatch[1];
  if (skillsMatch) sections.skills = skillsMatch[1];
  
  return sections;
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
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Look for comprehensive degree/university patterns
    if (line.match(/(?:university|college|institute|bachelor|master|phd|doctorate|degree|bs|ms|ba|ma|b\.tech|m\.tech|gpa)/i)) {
      const yearMatch = line.match(/\b(19|20)\d{2}(?:\s*[-−]\s*(19|20)\d{2})?\b/g);
      const years = yearMatch ? yearMatch[0] : '';
      
      // Try to separate institution and degree
      const parts = line.split('|');
      let institute = '';
      let degree = '';
      
      if (parts.length >= 2) {
        institute = parts[0].trim();
        degree = parts[1].trim();
      } else {
        // If no pipe separator, try to detect university name
        const universityMatch = line.match(/^([^\d]*?)(?:\s*\||\s*\d{4}|GPA)/i);
        institute = universityMatch ? universityMatch[1].trim() : line;
        degree = line.includes('Master') ? 'Master\'s Degree' : 
                line.includes('Bachelor') ? 'Bachelor\'s Degree' : 
                line.includes('B.Tech') ? 'B.Tech' : 'Degree';
      }
      
      education.push({
        degree: degree || 'Degree not specified',
        institute: institute || 'Institution not specified',
        years
      });
    }
  }
  
  return education;
}

function extractExperience(text: string): Array<{ role: string; org: string; duration: string; bullets: string[] }> {
  const experience = [];
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Look for job title patterns (role @ company - location, dates)
    if (line.match(/\b(?:scientist|engineer|researcher|developer|manager|intern|analyst)\b.*@.*(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{4})/i)) {
      const yearMatch = line.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}(?:[-−]\w+\s+\d{4})?/g);
      const duration = yearMatch ? yearMatch[0] : '';
      
      // Split role and organization
      const atIndex = line.indexOf('@');
      const dashIndex = line.indexOf(' - ');
      
      const role = atIndex > 0 ? line.substring(0, atIndex).trim() : line;
      const orgPart = atIndex > 0 ? line.substring(atIndex + 1) : '';
      const org = dashIndex > atIndex ? orgPart.substring(0, dashIndex - atIndex - 1).trim() : orgPart.trim();
      
      // Collect bullet points that follow
      const bullets = [];
      for (let j = i + 1; j < lines.length; j++) {
        const bulletLine = lines[j].trim();
        if (bulletLine.startsWith('•') || bulletLine.startsWith('-') || bulletLine.startsWith('*')) {
          bullets.push(bulletLine.replace(/^[\s•\-\*]+/, '').trim());
        } else if (bulletLine.match(/\b(?:scientist|engineer|researcher|developer|manager|intern|analyst)\b.*@/i) ||
                  bulletLine.match(/^[A-Z][a-z]+.*:|^Technical\s+Skills/i)) {
          break; // Next job or section
        }
      }
      
      if (bullets.length > 0) {
        experience.push({
          role: role,
          org: org,
          duration: duration,
          bullets: bullets
        });
      }
    }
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
