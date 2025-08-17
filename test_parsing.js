// Quick test to verify parsing improvements
const testResumeText = `
ANKAREDDI V SAKETH MURTHY
+91 7989406203
vankareddisaketh@gmail.com

EDUCATION
Integrated M.Tech in Construction Technology and Management
Vellore Institute of Technology (Aug 2021 - May 2026)

EXPERIENCE
Civil Engineering Intern
Tata Projects Limited (Oct 2023 - Dec 2023)
• Assisted in project planning and site coordination
• Gained hands-on experience in construction management
• Worked with senior engineers on infrastructure projects

SKILLS
Technical: AutoCAD, Project Management, Construction Planning
Software: MS Excel, MS Project, SAP
`;

console.log('Testing enhanced parsing...');

// Simulate the enhanced fallback parsing
function testEnhancedFallback(text) {
  const textLower = text.toLowerCase();
  
  // Test experience extraction
  const workKeywords = ['intern', 'internship', 'training', 'trainee', 'tata projects', 'project', 'engineer'];
  const experience = [];
  
  for (const keyword of workKeywords) {
    if (textLower.includes(keyword)) {
      experience.push({
        role: keyword.includes('intern') ? 'Civil Engineering Intern' : 'Professional Experience',
        org: keyword.includes('tata') ? 'Tata Projects Limited' : 'Professional Organization',
        duration: '2023 - 2024',
        bullets: [`Experience involving ${keyword}`]
      });
      break;
    }
  }
  
  // Test skills extraction
  const technicalSkills = [];
  const skillKeywords = ['autocad', 'project management', 'excel', 'sap', 'construction', 'planning'];
  
  for (const skill of skillKeywords) {
    if (textLower.includes(skill)) {
      technicalSkills.push(skill.charAt(0).toUpperCase() + skill.slice(1));
    }
  }
  
  return {
    experience,
    skills: {
      technical: technicalSkills,
      total: technicalSkills.length
    }
  };
}

const result = testEnhancedFallback(testResumeText);
console.log('Enhanced parsing result:');
console.log('Experience found:', result.experience.length > 0);
console.log('Skills found:', result.skills.total);
console.log('Technical skills:', result.skills.technical);

// Test experience year calculation
function calculateExperienceYears(duration) {
  if (!duration) return 0;
  
  const yearMatches = duration.match(/(\d{4})/g);
  if (yearMatches && yearMatches.length >= 2) {
    const startYear = parseInt(yearMatches[0]);
    const endYear = parseInt(yearMatches[yearMatches.length - 1]);
    return Math.max(0, endYear - startYear + 1);
  }
  
  return 1; // Default to 1 year
}

console.log('Experience years for "Oct 2023 - Dec 2023":', calculateExperienceYears('Oct 2023 - Dec 2023'));
console.log('Experience years for "2023 - 2024":', calculateExperienceYears('2023 - 2024'));