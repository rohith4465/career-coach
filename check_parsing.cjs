// Check parsing results for resume
const http = require('http');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/resumes/a03f1507-dc3a-444e-ab92-dba9cf7b4e9b',
  method: 'GET'
};

console.log('🔍 Checking enhanced parsing results...\n');

const req = http.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const resume = JSON.parse(data);
      const snapshot = resume.snapshot;
      
      console.log('=== ENHANCED PARSING TEST RESULTS ===');
      console.log('✅ Name:', snapshot?.name || '❌ NOT FOUND');
      console.log('✅ Email:', snapshot?.email || '❌ NOT FOUND');
      console.log('✅ Phone:', snapshot?.phone || '❌ NOT FOUND');
      
      console.log('\n📋 WORK EXPERIENCE:');
      const experiences = snapshot?.experience || [];
      console.log(`Found ${experiences.length} experience entries`);
      
      if (experiences.length > 0) {
        experiences.forEach((exp, i) => {
          console.log(`\n${i+1}. ${exp.role || 'Unknown Role'}`);
          console.log(`   Company: ${exp.org || 'Unknown Company'}`);
          console.log(`   Duration: ${exp.duration || 'Unknown Duration'}`);
          if (exp.bullets && exp.bullets.length > 0) {
            console.log(`   Responsibilities:`);
            exp.bullets.forEach(bullet => console.log(`     • ${bullet}`));
          }
        });
        
        // Check specifically for Tata Projects
        const tataExp = experiences.find(exp => 
          exp.org?.toLowerCase().includes('tata') || 
          exp.role?.toLowerCase().includes('tata')
        );
        
        console.log('\n🎯 TATA PROJECTS CHECK:');
        if (tataExp) {
          console.log('✅ Found Tata Projects experience!');
          console.log(`   Role: ${tataExp.role}`);
          console.log(`   Company: ${tataExp.org}`);
          console.log(`   Duration: ${tataExp.duration}`);
        } else {
          console.log('❌ Tata Projects experience not detected');
        }
      } else {
        console.log('❌ NO WORK EXPERIENCE FOUND - This is the main issue!');
      }
      
      console.log('\n💻 TECHNICAL SKILLS:');
      const techSkills = snapshot?.skills?.technical || [];
      console.log(`Found ${techSkills.length} technical skills`);
      
      if (techSkills.length > 0) {
        techSkills.forEach(skill => console.log(`✅ ${skill}`));
      } else {
        console.log('❌ NO TECHNICAL SKILLS FOUND - This is another issue!');
      }
      
      console.log('\n🎓 EDUCATION:');
      const education = snapshot?.education || [];
      console.log(`Found ${education.length} education entries`);
      
      if (education.length > 0) {
        education.forEach(edu => {
          console.log(`✅ ${edu.degree || 'Unknown Degree'}`);
          console.log(`   Institution: ${edu.institute || 'Unknown Institution'}`);
          console.log(`   Duration: ${edu.duration || edu.years || 'Unknown Duration'}`);
        });
      } else {
        console.log('❌ NO EDUCATION FOUND');
      }
      
      // Summary
      console.log('\n=== PARSING EFFECTIVENESS SUMMARY ===');
      const hasBasicInfo = snapshot?.name && snapshot?.email;
      const hasExperience = experiences.length > 0;
      const hasSkills = techSkills.length > 0;
      const hasEducation = education.length > 0;
      const hasTataProjects = experiences.some(exp => 
        exp.org?.toLowerCase().includes('tata')
      );
      
      console.log(`Basic Info: ${hasBasicInfo ? '✅' : '❌'}`);
      console.log(`Work Experience: ${hasExperience ? '✅' : '❌'}`);
      console.log(`Technical Skills: ${hasSkills ? '✅' : '❌'}`);
      console.log(`Education: ${hasEducation ? '✅' : '❌'}`);
      console.log(`Tata Projects Detected: ${hasTataProjects ? '✅' : '❌'}`);
      
      const score = [hasBasicInfo, hasExperience, hasSkills, hasEducation, hasTataProjects]
        .filter(Boolean).length;
      console.log(`\nOverall Parsing Score: ${score}/5`);
      
      if (score < 4) {
        console.log('\n⚠️ PARSING NEEDS IMPROVEMENT');
        console.log('The enhanced parsing logic may not be working as expected.');
        console.log('Key missing elements should be extracted from the resume.');
      } else {
        console.log('\n🎉 PARSING IS WORKING WELL');
        console.log('Enhanced parsing successfully extracted most resume elements.');
      }
      
    } catch (error) {
      console.error('❌ Error parsing response:', error.message);
      console.log('Raw response (first 500 chars):', data.substring(0, 500));
    }
  });
});

req.on('error', (error) => {
  console.error('❌ Request error:', error.message);
});

req.end();