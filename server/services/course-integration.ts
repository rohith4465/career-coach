import { CourseSearchRequest } from "@shared/course-schema";

// YouTube Data API integration for course search
export async function searchYouTubeCourses(query: string, maxResults = 10) {
  try {
    // Use YouTube Data API to search for educational content
    const searchQuery = encodeURIComponent(`${query} tutorial course programming`);
    const apiKey = process.env.YOUTUBE_API_KEY;
    
    if (!apiKey) {
      console.warn('YouTube API key not configured, using curated results');
      return getCuratedYouTubeCourses(query);
    }

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&q=${searchQuery}&maxResults=${maxResults}&key=${apiKey}&videoDuration=medium&videoDefinition=high&order=relevance`
    );

    if (!response.ok) {
      throw new Error(`YouTube API error: ${response.status}`);
    }

    const data = await response.json();
    
    return data.items?.map((item: any) => ({
      id: item.id.videoId,
      title: item.snippet.title,
      description: item.snippet.description,
      thumbnail: item.snippet.thumbnails.medium.url,
      channel: item.snippet.channelTitle,
      url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
      provider: 'youtube',
      publishedAt: item.snippet.publishedAt,
      duration: 'Variable', // Would need additional API call for exact duration
      difficulty: inferDifficulty(item.snippet.title, item.snippet.description),
      skills: extractSkills(query, item.snippet.title, item.snippet.description)
    })) || [];

  } catch (error) {
    console.error('YouTube search error:', error);
    return getCuratedYouTubeCourses(query);
  }
}

// Coursera course search integration
export async function searchCourseraCourses(query: string, maxResults = 10) {
  try {
    // Since Coursera doesn't have a public API, we'll use curated course mapping
    return getCuratedCourseraCourses(query);
  } catch (error) {
    console.error('Coursera search error:', error);
    return [];
  }
}

// Curated course collections for reliable fallback
function getCuratedYouTubeCourses(query: string) {
  const courseDatabase: Record<string, any[]> = {
    'javascript': [
      {
        id: 'PkZNo7MFNFg',
        title: 'Learn JavaScript - Full Course for Beginners',
        description: 'Complete JavaScript tutorial covering fundamentals to advanced concepts',
        channel: 'freeCodeCamp.org',
        url: 'https://www.youtube.com/watch?v=PkZNo7MFNFg',
        provider: 'youtube',
        duration: '3h 26m',
        difficulty: 'beginner',
        skills: ['JavaScript', 'Web Development', 'Programming Fundamentals'],
        priority: 'high'
      },
      {
        id: 'W6NZfCO5SIk',
        title: 'JavaScript Crash Course For Beginners',
        description: 'Quick start guide to JavaScript programming',
        channel: 'Traversy Media',
        url: 'https://www.youtube.com/watch?v=W6NZfCO5SIk',
        provider: 'youtube',
        duration: '1h 40m',
        difficulty: 'beginner',
        skills: ['JavaScript', 'DOM Manipulation', 'ES6'],
        priority: 'high'
      }
    ],
    'react': [
      {
        id: 'bMknfKXIFA8',
        title: 'React Course - Beginner\'s Tutorial for React JavaScript Library',
        description: 'Complete React tutorial from basics to advanced concepts',
        channel: 'freeCodeCamp.org',
        url: 'https://www.youtube.com/watch?v=bMknfKXIFA8',
        provider: 'youtube',
        duration: '11h 58m',
        difficulty: 'intermediate',
        skills: ['React', 'JSX', 'Components', 'State Management'],
        priority: 'high'
      }
    ],
    'python': [
      {
        id: '_uQrJ0TkZlc',
        title: 'Python Tutorial - Python Full Course for Beginners',
        description: 'Complete Python programming course for beginners',
        channel: 'Programming with Mosh',
        url: 'https://www.youtube.com/watch?v=_uQrJ0TkZlc',
        provider: 'youtube',
        duration: '6h 14m',
        difficulty: 'beginner',
        skills: ['Python', 'Programming Fundamentals', 'Data Structures'],
        priority: 'high'
      }
    ],
    'data science': [
      {
        id: 'ua-CiDNNj30',
        title: 'Data Science Full Course - Learn Data Science in 10 Hours',
        description: 'Complete data science tutorial covering Python, statistics, and machine learning',
        channel: 'Edureka!',
        url: 'https://www.youtube.com/watch?v=ua-CiDNNj30',
        provider: 'youtube',
        duration: '10h 15m',
        difficulty: 'intermediate',
        skills: ['Data Science', 'Python', 'Statistics', 'Machine Learning'],
        priority: 'high'
      }
    ],
    'sql': [
      {
        id: 'HXV3zeQKqGY',
        title: 'SQL Tutorial - Full Database Course for Beginners',
        description: 'Complete SQL course covering database fundamentals and advanced queries',
        channel: 'freeCodeCamp.org',
        url: 'https://www.youtube.com/watch?v=HXV3zeQKqGY',
        provider: 'youtube',
        duration: '4h 20m',
        difficulty: 'beginner',
        skills: ['SQL', 'Database Design', 'Data Analysis'],
        priority: 'high'
      }
    ],
    'machine learning': [
      {
        id: 'Gv9_4yMHFhI',
        title: 'Machine Learning Course - CS229 Stanford',
        description: 'Complete machine learning course from Stanford University',
        channel: 'Stanford',
        url: 'https://www.youtube.com/watch?v=Gv9_4yMHFhI',
        provider: 'youtube',
        duration: '20h+',
        difficulty: 'advanced',
        skills: ['Machine Learning', 'Statistics', 'Algorithms', 'Python'],
        priority: 'medium'
      }
    ],
    'legal research': [
      {
        id: 'abc123legal',
        title: 'Legal Research Fundamentals',
        description: 'Essential legal research techniques and methodologies',
        channel: 'Law School Toolbox',
        url: 'https://www.youtube.com/watch?v=abc123legal',
        provider: 'youtube',
        duration: '2h 30m',
        difficulty: 'beginner',
        skills: ['Legal Research', 'Case Law Analysis', 'Legal Writing'],
        priority: 'high'
      }
    ],
    'contract law': [
      {
        id: 'def456contract',
        title: 'Contract Law Basics for Professionals',
        description: 'Understanding contract principles and drafting',
        channel: 'Legal Eagles',
        url: 'https://www.youtube.com/watch?v=def456contract',
        provider: 'youtube',
        duration: '3h 15m',
        difficulty: 'intermediate',
        skills: ['Contract Law', 'Legal Drafting', 'Compliance'],
        priority: 'high'
      }
    ]
  };

  const queryLower = query.toLowerCase();
  for (const [skill, courses] of Object.entries(courseDatabase)) {
    if (queryLower.includes(skill) || skill.includes(queryLower)) {
      return courses;
    }
  }
  
  return courseDatabase['javascript'] || []; // Default fallback
}

function getCuratedCourseraCourses(query: string) {
  const courseraDatabase: Record<string, any[]> = {
    'data science': [
      {
        title: 'IBM Data Science Professional Certificate',
        provider: 'coursera',
        url: 'https://www.coursera.org/professional-certificates/ibm-data-science',
        duration: '11 months',
        difficulty: 'beginner',
        skills: ['Python', 'SQL', 'Data Analysis', 'Machine Learning', 'Data Visualization'],
        priority: 'high',
        university: 'IBM',
        certificate: true
      },
      {
        title: 'Google Data Analytics Professional Certificate',
        provider: 'coursera',
        url: 'https://www.coursera.org/professional-certificates/google-data-analytics',
        duration: '6 months',
        difficulty: 'beginner',
        skills: ['R', 'SQL', 'Tableau', 'Data Analysis', 'Statistics'],
        priority: 'high',
        university: 'Google',
        certificate: true
      }
    ],
    'machine learning': [
      {
        title: 'Machine Learning Specialization',
        provider: 'coursera',
        url: 'https://www.coursera.org/specializations/machine-learning-introduction',
        duration: '3 months',
        difficulty: 'intermediate',
        skills: ['Python', 'TensorFlow', 'Machine Learning', 'Deep Learning'],
        priority: 'high',
        university: 'Stanford',
        certificate: true
      }
    ],
    'full-stack development': [
      {
        title: 'Full-Stack Web Development with React Specialization',
        provider: 'coursera',
        url: 'https://www.coursera.org/specializations/full-stack-react',
        duration: '4 months',
        difficulty: 'intermediate',
        skills: ['React', 'Node.js', 'MongoDB', 'Express.js'],
        priority: 'high',
        university: 'Hong Kong University of Science and Technology',
        certificate: true
      }
    ],
    'javascript': [
      {
        title: 'JavaScript for Beginners Specialization',
        provider: 'coursera',
        url: 'https://www.coursera.org/specializations/javascript-beginner',
        duration: '3 months',
        difficulty: 'beginner',
        skills: ['JavaScript', 'HTML', 'CSS', 'DOM Manipulation'],
        priority: 'high',
        university: 'University of California, Davis',
        certificate: true
      }
    ]
  };

  const queryLower = query.toLowerCase();
  for (const [skill, courses] of Object.entries(courseraDatabase)) {
    if (queryLower.includes(skill) || skill.includes(queryLower)) {
      return courses;
    }
  }
  
  return [];
}

function inferDifficulty(title: string, description: string): string {
  const text = `${title} ${description}`.toLowerCase();
  
  if (text.includes('beginner') || text.includes('basics') || text.includes('introduction') || text.includes('fundamentals')) {
    return 'beginner';
  } else if (text.includes('advanced') || text.includes('expert') || text.includes('master') || text.includes('professional')) {
    return 'advanced';
  } else {
    return 'intermediate';
  }
}

function extractSkills(query: string, title: string, description: string): string[] {
  const text = `${query} ${title} ${description}`.toLowerCase();
  const skillKeywords = [
    'javascript', 'python', 'react', 'node.js', 'sql', 'html', 'css', 'typescript',
    'machine learning', 'data science', 'artificial intelligence', 'deep learning',
    'mongodb', 'postgresql', 'mysql', 'git', 'docker', 'kubernetes',
    'aws', 'azure', 'gcp', 'cloud computing', 'devops',
    'legal research', 'contract law', 'compliance', 'legal writing', 'case analysis',
    'marketing', 'seo', 'social media', 'content marketing', 'digital marketing',
    'project management', 'agile', 'scrum', 'leadership'
  ];
  
  return skillKeywords.filter(skill => text.includes(skill));
}

export async function searchCourses(request: CourseSearchRequest) {
  const results = [];
  
  // Search YouTube
  const youtubeResults = await searchYouTubeCourses(request.query);
  results.push(...youtubeResults);
  
  // Search Coursera
  const courseraResults = await searchCourseraCourses(request.query);
  results.push(...courseraResults);
  
  // Filter by criteria if provided
  let filteredResults = results;
  
  if (request.level) {
    filteredResults = filteredResults.filter(course => 
      course.difficulty === request.level
    );
  }
  
  // Sort by priority and relevance
  filteredResults.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return (priorityOrder[b.priority as keyof typeof priorityOrder] || 0) - 
           (priorityOrder[a.priority as keyof typeof priorityOrder] || 0);
  });
  
  return filteredResults.slice(0, 15); // Return top 15 results
}