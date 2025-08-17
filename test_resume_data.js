// Test script to check actual parsing results
const fetch = require('http');

const options = {
  hostname: 'localhost',
  port: 5000,
  path: '/api/resumes/a03f1507-dc3a-444e-ab92-dba9cf7b4e9b',
  method: 'GET'
};

const req = fetch.request(options, (res) => {
  let data = '';
  
  res.on('data', (chunk) => {
    data += chunk;
  });
  
  res.on('end', () => {
    try {
      const resume = JSON.parse(data);
      console.log('=== PARSING TEST RESULTS ===');
      console.log('Name:', resume.snapshot?.name || 'NOT FOUND');
      console.log('Email:', resume.snapshot?.email || 'NOT FOUND');
      console.log('Experience count:', resume.snapshot?.experience?.length || 0);
      
      if (resume.snapshot?.experience?.length > 0) {
        console.log('\nWORK EXPERIENCE:');
        resume.snapshot.experience.forEach((exp, i) => {
          console.log(`${i+1}. ${exp.role} at ${exp.org} (${exp.duration})`);
          if (exp.bullets) {
            exp.bullets.forEach(bullet => console.log(`   • ${bullet}`));
          }
        });
      } else {
        console.log('⚠️ NO WORK EXPERIENCE FOUND');
      }
      
      console.log('\nTECHNICAL SKILLS:');
      const techSkills = resume.snapshot?.skills?.technical || [];
      if (techSkills.length > 0) {
        console.log('Technical skills found:', techSkills.length);
        techSkills.forEach(skill => console.log(`• ${skill}`));
      } else {
        console.log('⚠️ NO TECHNICAL SKILLS FOUND');
      }
      
      console.log('\nEDUCATION:');
      const education = resume.snapshot?.education || [];
      if (education.length > 0) {
        education.forEach(edu => {
          console.log(`• ${edu.degree} at ${edu.institute} (${edu.duration || edu.years})`);
        });
      } else {
        console.log('⚠️ NO EDUCATION FOUND');
      }
      
      // Check for Tata Projects specifically
      const tataExperience = resume.snapshot?.experience?.find(exp => 
        exp.org?.toLowerCase().includes('tata')
      );
      console.log('\n🔍 TATA PROJECTS CHECK:');
      console.log('Found Tata Projects experience:', tataExperience ? 'YES' : 'NO');
      
      if (tataExperience) {
        console.log('Role:', tataExperience.role);
        console.log('Organization:', tataExperience.org);
        console.log('Duration:', tataExperience.duration);
      }
      
    } catch (error) {
      console.error('Error parsing response:', error);
      console.log('Raw response:', data.substring(0, 500));
    }
  });
});

req.on('error', (error) => {
  console.error('Request error:', error);
});

req.end();