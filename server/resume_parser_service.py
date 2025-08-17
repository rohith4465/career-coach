#!/usr/bin/env python3
"""
Resume Parser Service using pyresparser
Provides structured resume parsing with comprehensive field extraction
"""

import json
import sys
import tempfile
import os
from typing import Dict, List, Any, Optional
import traceback

# Import parsing libraries
try:
    import docx2txt
    import pdfplumber
    import nltk
    from pathlib import Path
    
    # Download required NLTK data if not present
    try:
        nltk.data.find('tokenizers/punkt')
    except LookupError:
        nltk.download('punkt')
    
    try:
        nltk.data.find('corpora/stopwords')
    except LookupError:
        nltk.download('stopwords')
    
    try:
        nltk.data.find('tokenizers/punkt_tab')
    except LookupError:
        nltk.download('punkt_tab')
        
except ImportError as e:
    print(json.dumps({"error": f"Import error: {str(e)}"}))
    sys.exit(1)

def extract_text_from_pdf(file_path: str) -> str:
    """Extract text from PDF using pdfplumber"""
    try:
        text = ""
        with pdfplumber.open(file_path) as pdf:
            for page in pdf.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"
        return text.strip()
    except Exception as e:
        raise Exception(f"PDF extraction failed: {str(e)}")

def extract_text_from_docx(file_path: str) -> str:
    """Extract text from DOCX using docx2txt"""
    try:
        text = docx2txt.process(file_path)
        return text.strip() if text else ""
    except Exception as e:
        raise Exception(f"DOCX extraction failed: {str(e)}")

def extract_contact_info(text: str) -> Dict[str, Optional[str]]:
    """Extract contact information using regex patterns"""
    import re
    
    # Email pattern
    email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
    emails = re.findall(email_pattern, text)
    
    # Phone pattern (various formats) - fixed character range
    phone_pattern = r'(?:\+?1[.\s-]?)?\(?([0-9]{3})\)?[.\s-]?([0-9]{3})[.\s-]?([0-9]{4})|(?:\+91[.\s-]?)?[789]\d{9}'
    phones = re.findall(phone_pattern, text)
    
    # Name extraction (first line that looks like a name)
    lines = text.split('\n')
    name = None
    for line in lines[:5]:  # Check first 5 lines
        line = line.strip()
        if len(line) > 2 and len(line) < 50 and not any(char.isdigit() for char in line):
            if not any(keyword in line.lower() for keyword in ['email', 'phone', 'address', 'tel', '@']):
                name = line
                break
    
    # LinkedIn pattern - fixed character range  
    linkedin_pattern = r'(?:https?://)?(?:www\.)?linkedin\.com/in/([A-Za-z0-9-]+)'
    linkedin_matches = re.findall(linkedin_pattern, text)
    
    return {
        'name': name,
        'email': emails[0] if emails else None,
        'phone': ''.join(phones[0]) if phones and phones[0] else None,
        'linkedin': f"linkedin.com/in/{linkedin_matches[0]}" if linkedin_matches else None
    }

def extract_education(text: str) -> List[Dict[str, str]]:
    """Extract education information with enhanced patterns"""
    import re
    
    education = []
    
    # Enhanced degree patterns to catch more variations
    degree_patterns = [
        r'\b(Integrated\s+M\.?Tech\s+in\s+[A-Za-z\s&,-]+)\b',
        r'\b((?:Bachelor|Master|Ph\.?D|M\.?Tech|B\.?Tech|M\.?S|B\.?S|MBA|M\.?A|B\.?A|BSc|MSc|BE|ME)\s*(?:of|in|degrees?)?\s*[A-Za-z\s&,-]*?)\b',
        r'\b([A-Z]{2,4})\s+(?:in|of)\s+([A-Za-z\s&,-]+)\b'
    ]
    
    # Enhanced university/institute patterns
    institute_patterns = [
        r'\b(Vellore\s+Institute\s+of\s+Technology[,\s]*[A-Za-z]*)\b',
        r'\b((?:University|Institute|College|School)\s+of\s+[A-Za-z\s&,-]+)\b',
        r'\b([A-Za-z\s&,-]*\s+(?:University|Institute|College|School))\b',
        r'\b(IIT|VIT|BITS|MIT|NIT|IIM|IIIT)\b',
        r'\b(Indian\s+Institute\s+of\s+Technology[A-Za-z\s,-]*)\b',
        r'\b(Birla\s+Institute\s+of\s+Technology[A-Za-z\s,-]*)\b'
    ]
    
    # Year patterns
    year_pattern = r'\b((?:19|20)\d{2})\b'
    
    # Find education sections
    education_sections = []
    lines = text.split('\n')
    
    in_education_section = False
    current_section = []
    
    for line in lines:
        line = line.strip()
        if not line:
            continue
            
        # Check if this is an education header
        if any(header in line.lower() for header in ['education', 'academic', 'qualification']):
            in_education_section = True
            current_section = []
            continue
        
        # Check if we've moved to a different section
        if in_education_section and any(header in line.lower() for header in ['experience', 'work', 'skill', 'project', 'achievement']):
            if current_section:
                education_sections.append('\n'.join(current_section))
            in_education_section = False
            current_section = []
        
        if in_education_section:
            current_section.append(line)
    
    # Add any remaining education section
    if current_section:
        education_sections.append('\n'.join(current_section))
    
    # If no dedicated education section found, search entire text
    if not education_sections:
        education_sections = [text]
    
    # Extract education entries
    for section in education_sections:
        degrees_found = []
        institutes_found = []
        years_found = []
        
        # Find degrees
        for pattern in degree_patterns:
            matches = re.finditer(pattern, section, re.IGNORECASE)
            for match in matches:
                degrees_found.append(match.group(1).strip())
        
        # Find institutes
        for pattern in institute_patterns:
            matches = re.finditer(pattern, section, re.IGNORECASE)
            for match in matches:
                institutes_found.append(match.group(1).strip())
        
        # Find years
        years = re.findall(year_pattern, section)
        years_found.extend(years)
        
        # Create education entries
        if degrees_found or institutes_found:
            degree = degrees_found[0] if degrees_found else "Degree"
            institute = institutes_found[0] if institutes_found else "Institute"
            year_range = f"{min(years_found)} - {max(years_found)}" if len(years_found) >= 2 else years_found[0] if years_found else ""
            
            education.append({
                'degree': degree,
                'institute': institute,
                'duration': year_range,
                'location': '',
                'gpa': ''
            })
    
    return education

def extract_experience(text: str) -> List[Dict[str, Any]]:
    """Extract work experience with enhanced patterns"""
    import re
    
    experience = []
    
    # Find experience section
    lines = text.split('\n')
    in_experience_section = False
    current_entries = []
    current_entry = []
    
    for line in lines:
        line = line.strip()
        if not line:
            continue
        
        # Check for experience headers
        if any(header in line.lower() for header in ['experience', 'work', 'employment', 'career', 'internship']):
            in_experience_section = True
            continue
        
        # Check if we've moved to a different section
        if in_experience_section and any(header in line.lower() for header in ['education', 'skill', 'project', 'achievement', 'certification']):
            if current_entry:
                current_entries.append('\n'.join(current_entry))
            in_experience_section = False
            break
        
        if in_experience_section:
            # Check if this line looks like a new job entry (contains role/company pattern)
            if re.search(r'[A-Za-z]+[\s,—-]+[A-Za-z\s&,.()-]+[\s,—-]+[A-Za-z\s,]+\d{4}', line):
                if current_entry:
                    current_entries.append('\n'.join(current_entry))
                current_entry = [line]
            else:
                current_entry.append(line)
    
    # Add final entry
    if current_entry:
        current_entries.append('\n'.join(current_entry))
    
    # Parse each experience entry
    for entry in current_entries:
        if not entry.strip():
            continue
            
        # Extract job details using patterns
        role_match = re.search(r'^([A-Za-z\s,&-]+?)[\s—-]+([A-Za-z\s&,.()-]+?)[\s—-]+([A-Za-z\s,]+)[\s—-]*([A-Za-z]+\s+\d{4}\s*[—-–]*\s*[A-Za-z]*\s*\d*)', entry)
        
        if role_match:
            role = role_match.group(1).strip()
            org = role_match.group(2).strip()
            location = role_match.group(3).strip()
            duration = role_match.group(4).strip()
            
            # Extract bullet points (lines starting with •, -, or indented)
            bullets = []
            for line in entry.split('\n')[1:]:  # Skip first line (header)
                line = line.strip()
                if line and (line.startswith('•') or line.startswith('-') or line.startswith('  ')):
                    bullets.append(line.lstrip('•- ').strip())
            
            experience.append({
                'role': role,
                'org': org,
                'location': location,
                'duration': duration,
                'bullets': bullets if bullets else [entry.split('\n')[1] if len(entry.split('\n')) > 1 else '']
            })
        else:
            # Fallback: create basic entry from content
            lines = entry.split('\n')
            if lines:
                experience.append({
                    'role': lines[0] if lines else 'Position',
                    'org': 'Company',
                    'location': '',
                    'duration': '',
                    'bullets': lines[1:] if len(lines) > 1 else []
                })
    
    return experience

def extract_skills(text: str) -> Dict[str, List[str]]:
    """Extract skills from resume with enhanced categorization"""
    import re
    
    # Comprehensive technical skills database
    technical_skills = [
        'Python', 'Java', 'JavaScript', 'C++', 'C#', 'Ruby', 'PHP', 'Swift', 'Kotlin',
        'React', 'Angular', 'Vue', 'Node.js', 'Express', 'Django', 'Flask', 'Spring',
        'HTML', 'CSS', 'SQL', 'MongoDB', 'PostgreSQL', 'MySQL', 'Redis',
        'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Git', 'Linux',
        'AutoCAD', 'STAAD.Pro', 'Fusion 360', 'Excel', 'PowerPoint', 'MATLAB',
        'Structural Analysis', 'Steel Design', 'RCC Design', 'Construction Planning',
        'BIM', 'Revit', 'SketchUp', 'Project Management', 'Cost Estimation'
    ]
    
    # Engineering and construction tools
    engineering_tools = [
        'AutoCAD', 'STAAD.Pro', 'ETABS', 'SAP2000', 'Fusion 360', 'SolidWorks',
        'Revit', 'Bentley', 'Primavera', 'MS Project', 'SketchUp', 'ANSYS',
        'MATLAB', 'Excel', 'PowerPoint', 'Word', 'Outlook'
    ]
    
    # Soft skills
    soft_skills = [
        'Leadership', 'Communication', 'Teamwork', 'Problem Solving', 'Time Management',
        'Project Management', 'Team Collaboration', 'Attention to Detail', 'Critical Thinking',
        'Effective Communication', 'Construction Planning', 'Contract Management'
    ]
    
    found_technical = []
    found_soft = []
    found_tools = []
    
    # Find skills in text (case-insensitive)
    text_lower = text.lower()
    
    for skill in technical_skills:
        if skill.lower() in text_lower:
            found_technical.append(skill)
    
    for skill in engineering_tools:
        if skill.lower() in text_lower:
            found_tools.append(skill)
    
    for skill in soft_skills:
        if skill.lower() in text_lower:
            found_soft.append(skill)
    
    # Find skills section specifically
    lines = text.split('\n')
    in_skills_section = False
    skills_content = []
    
    for line in lines:
        line = line.strip()
        if not line:
            continue
        
        if any(header in line.lower() for header in ['skill', 'technical', 'competenc', 'proficienc']):
            in_skills_section = True
            continue
        
        if in_skills_section and any(header in line.lower() for header in ['experience', 'education', 'project', 'achievement', 'work']):
            break
        
        if in_skills_section:
            skills_content.append(line)
    
    # Parse skills from dedicated section
    if skills_content:
        skills_text = ' '.join(skills_content)
        
        # Look for comma-separated or colon-separated skills
        skill_lines = []
        for line in skills_content:
            # Split by common separators
            if ':' in line:
                parts = line.split(':')
                if len(parts) > 1:
                    skill_lines.extend([s.strip() for s in parts[1].split(',')])
            else:
                skill_lines.extend([s.strip() for s in line.split(',')])
        
        # Add found skills to appropriate categories
        for skill in skill_lines:
            skill = skill.strip()
            if skill and len(skill) > 1:
                if any(tech.lower() in skill.lower() for tech in technical_skills):
                    if skill not in found_technical:
                        found_technical.append(skill)
                elif any(tool.lower() in skill.lower() for tool in engineering_tools):
                    if skill not in found_tools:
                        found_tools.append(skill)
                elif any(soft.lower() in skill.lower() for soft in soft_skills):
                    if skill not in found_soft:
                        found_soft.append(skill)
    
    # Remove duplicates and limit results
    return {
        'technical': list(set(found_technical))[:15],
        'soft': list(set(found_soft))[:10],
        'tools': list(set(found_tools))[:15]
    }

def parse_resume(file_path: str, filename: str) -> Dict[str, Any]:
    """Main parsing function"""
    try:
        # Extract text based on file type
        if filename.lower().endswith('.pdf'):
            text = extract_text_from_pdf(file_path)
        elif filename.lower().endswith(('.docx', '.doc')):
            text = extract_text_from_docx(file_path)
        else:
            raise Exception(f"Unsupported file type: {filename}")
        
        if not text or len(text.strip()) < 10:
            raise Exception("No readable text found in document")
        
        # Extract structured information
        contact_info = extract_contact_info(text)
        education = extract_education(text)
        experience = extract_experience(text)
        skills = extract_skills(text)
        
        # Compile results
        result = {
            'name': contact_info.get('name', ''),
            'email': contact_info.get('email', ''),
            'phone': contact_info.get('phone', ''),
            'links': [link for link in [contact_info.get('linkedin')] if link],
            'experience': experience,
            'education': education,
            'skills': skills,
            'warnings': []
        }
        
        # Add warnings for missing data
        if not result['education']:
            result['warnings'].append('No education section found')
        if not result['experience']:
            result['warnings'].append('No work experience found')
        if not any(result['skills'].values()):
            result['warnings'].append('No skills identified')
        
        return result
        
    except Exception as e:
        return {
            'error': str(e),
            'traceback': traceback.format_exc()
        }

def main():
    """Main function to handle command line arguments"""
    if len(sys.argv) != 3:
        print(json.dumps({"error": "Usage: python resume_parser_service.py <file_path> <filename>"}))
        sys.exit(1)
    
    file_path = sys.argv[1]
    filename = sys.argv[2]
    
    if not os.path.exists(file_path):
        print(json.dumps({"error": f"File not found: {file_path}"}))
        sys.exit(1)
    
    result = parse_resume(file_path, filename)
    print(json.dumps(result, indent=2))

if __name__ == "__main__":
    main()