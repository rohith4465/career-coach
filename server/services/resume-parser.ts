import { type ResumeSnapshot } from "@shared/schema";
import { createHash } from "crypto";

// Simplified parser - in production would use libraries like pdf-parse, mammoth
export async function parseResumeFile(buffer: Buffer, filename: string): Promise<{ snapshot: ResumeSnapshot; hash: string }> {
  // Generate file hash for caching
  const hash = createHash('sha256').update(buffer).digest('hex');
  
  // Basic text extraction simulation
  // In production, use pdf-parse for PDFs and mammoth for DOCX
  const text = extractTextFromBuffer(buffer, filename);
  
  // Parse structured data from text
  const snapshot = parseStructuredData(text);
  
  return { snapshot, hash };
}

function extractTextFromBuffer(buffer: Buffer, filename: string): string {
  // Simplified text extraction
  // In production, implement proper PDF/DOCX parsing
  const ext = filename.toLowerCase().split('.').pop();
  
  if (ext === 'pdf') {
    // Would use pdf-parse library
    return buffer.toString('utf-8', 0, Math.min(buffer.length, 1000));
  } else if (ext === 'docx') {
    // Would use mammoth library
    return buffer.toString('utf-8', 0, Math.min(buffer.length, 1000));
  }
  
  return buffer.toString('utf-8');
}

function parseStructuredData(text: string): ResumeSnapshot {
  // Simplified parsing logic
  // In production, use NLP libraries or regex patterns
  
  const emailMatch = text.match(/[\w\.-]+@[\w\.-]+\.\w+/);
  const phoneMatch = text.match(/[\+]?[1-9]?[\d\s\-\(\)]{10,}/);
  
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
  
  // Basic section detection
  const educationMatch = text.match(/(?:EDUCATION|Education)([\s\S]*?)(?:EXPERIENCE|Experience|SKILLS|Skills|$)/i);
  const experienceMatch = text.match(/(?:EXPERIENCE|Experience|WORK|Work)([\s\S]*?)(?:EDUCATION|Education|SKILLS|Skills|$)/i);
  const skillsMatch = text.match(/(?:SKILLS|Skills|TECHNICAL|Technical)([\s\S]*?)(?:EDUCATION|Education|EXPERIENCE|Experience|$)/i);
  
  if (educationMatch) sections.education = educationMatch[1];
  if (experienceMatch) sections.experience = experienceMatch[1];
  if (skillsMatch) sections.skills = skillsMatch[1];
  
  return sections;
}

function extractName(text: string): string | null {
  // Basic name extraction from first lines
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  const firstLine = lines[0]?.trim();
  
  if (firstLine && firstLine.length < 50 && !firstLine.includes('@') && !firstLine.includes('http')) {
    return firstLine;
  }
  
  return null;
}

function extractLinks(text: string): string[] {
  const links: string[] = [];
  
  // LinkedIn
  const linkedinMatch = text.match(/linkedin\.com\/in\/[\w\-]+/i);
  if (linkedinMatch) links.push(linkedinMatch[0]);
  
  // GitHub
  const githubMatch = text.match(/github\.com\/[\w\-]+/i);
  if (githubMatch) links.push(githubMatch[0]);
  
  // Other URLs
  const urlMatches = text.match(/https?:\/\/[\w\.-]+/g);
  if (urlMatches) {
    links.push(...urlMatches.filter(url => 
      !links.some(existing => existing.includes(url))
    ));
  }
  
  return links;
}

function extractEducation(text: string): Array<{ degree: string; institute: string; years: string }> {
  const education = [];
  const lines = text.split('\n').filter(line => line.trim().length > 0);
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Look for degree patterns
    if (line.match(/bachelor|master|phd|doctorate|degree|bs|ms|ba|ma/i)) {
      const yearMatch = line.match(/\b(19|20)\d{2}\b/g);
      const years = yearMatch ? yearMatch.join('-') : '';
      
      education.push({
        degree: line,
        institute: lines[i + 1]?.trim() || '',
        years
      });
    }
  }
  
  return education;
}

function extractExperience(text: string): Array<{ role: string; org: string; duration: string; bullets: string[] }> {
  const experience = [];
  const sections = text.split(/\n\s*\n/); // Split by double newlines
  
  for (const section of sections) {
    const lines = section.split('\n').filter(line => line.trim().length > 0);
    if (lines.length < 2) continue;
    
    const firstLine = lines[0].trim();
    const bullets = lines.slice(1).filter(line => 
      line.trim().startsWith('•') || line.trim().startsWith('-') || line.trim().startsWith('*')
    );
    
    if (bullets.length > 0) {
      const yearMatch = firstLine.match(/\b(19|20)\d{2}\b/g);
      
      experience.push({
        role: firstLine.split(/\s+at\s+|\s+@\s+/i)[0] || firstLine,
        org: firstLine.split(/\s+at\s+|\s+@\s+/i)[1] || '',
        duration: yearMatch ? yearMatch.join('-') : '',
        bullets: bullets.map(bullet => bullet.replace(/^[\s•\-\*]+/, '').trim())
      });
    }
  }
  
  return experience;
}

function extractSkills(text: string): { technical: string[]; soft: string[]; tools: string[] } {
  const allSkills = text.split(/[,\n]/).map(skill => skill.trim()).filter(skill => skill.length > 0);
  
  const technicalKeywords = ['javascript', 'python', 'react', 'node', 'sql', 'java', 'c++', 'html', 'css'];
  const toolKeywords = ['docker', 'kubernetes', 'aws', 'git', 'jenkins', 'jira', 'slack'];
  const softKeywords = ['leadership', 'communication', 'teamwork', 'problem', 'analytical'];
  
  const technical = allSkills.filter(skill => 
    technicalKeywords.some(keyword => skill.toLowerCase().includes(keyword))
  );
  
  const tools = allSkills.filter(skill => 
    toolKeywords.some(keyword => skill.toLowerCase().includes(keyword))
  );
  
  const soft = allSkills.filter(skill => 
    softKeywords.some(keyword => skill.toLowerCase().includes(keyword))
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
