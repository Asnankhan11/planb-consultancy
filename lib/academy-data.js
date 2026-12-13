/* Shared Interview Academy data, categories, and filtering helpers for server and browser. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PlanBAcademyData = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const COURSE_CATEGORIES = [
    'HR Interview Preparation',
    'Customer Support Interview',
    'Telecalling & Sales Interview',
    'Voice Process Training',
    'Chat Process Training',
    'English Communication',
    'Freshers Interview Preparation',
    'Resume & Professional Skills'
  ];

  const QUESTION_CATEGORIES = [
    'Tell Me About Yourself',
    'HR Questions',
    'Strengths & Weaknesses',
    'Customer Support',
    'Sales & Telecalling',
    'Situational Questions',
    'Communication Skills'
  ];

  const COURSE_LEVELS = ['Beginner', 'Intermediate', 'All Levels'];
  const ACCESS_TYPES = ['FREE', 'PREMIUM'];
  const QUESTION_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];

  const INITIAL_COURSES = [
    {
      id: 1,
      slug: 'hr-interview-preparation-essentials',
      title: 'HR Interview Foundations & Common Questions',
      category: 'HR Interview Preparation',
      description: 'Structure clear, honest answers for HR screening rounds, salary discussions, availability checks, and career-goal questions.',
      level: 'All Levels',
      duration: '4 Modules · 60 mins',
      thumbnail_key: 'hr',
      access_type: 'FREE',
      price: 0,
      original_price: null,
      passing_percentage: 70,
      status: 'Published'
    },
    {
      id: 2,
      slug: 'customer-support-interview-readiness',
      title: 'Customer Support & Service Excellence',
      category: 'Customer Support Interview',
      description: 'Practise empathy statements, ticket escalation clarity, first-contact resolution mindset, and de-escalating upset callers.',
      level: 'Beginner',
      duration: '5 Modules · 75 mins',
      thumbnail_key: 'support',
      access_type: 'FREE',
      price: 0,
      original_price: null,
      passing_percentage: 70,
      status: 'Published'
    },
    {
      id: 3,
      slug: 'telecalling-and-sales-interview-prep',
      title: 'Telecalling & Outbound Sales Pitching',
      category: 'Telecalling & Sales Interview',
      description: 'Learn opening hooks, discovery questioning, objection handling, and follow-up discipline for telesales and field-sales interviews.',
      level: 'Beginner',
      duration: '4 Modules · 65 mins',
      thumbnail_key: 'sales',
      access_type: 'PREMIUM',
      price: 499,
      original_price: 999,
      passing_percentage: 70,
      status: 'Published'
    },
    {
      id: 4,
      slug: 'voice-process-communication-training',
      title: 'Voice Process Readiness & Call Etiquette',
      category: 'Voice Process Training',
      description: 'Improve voice modulation, pace, active listening cues, call hold/transfer etiquette, and clear pronunciation for voice roles.',
      level: 'Intermediate',
      duration: '4 Modules · 70 mins',
      thumbnail_key: 'voice',
      access_type: 'PREMIUM',
      price: 599,
      original_price: 1199,
      passing_percentage: 70,
      status: 'Published'
    },
    {
      id: 5,
      slug: 'chat-and-email-process-training',
      title: 'Chat & Email Support Writing Lab',
      category: 'Chat Process Training',
      description: 'Master concise written replies, tone control, accurate punctuation, and managing concurrent customer chat windows calmly.',
      level: 'Beginner',
      duration: '3 Modules · 50 mins',
      thumbnail_key: 'chat',
      access_type: 'FREE',
      price: 0,
      original_price: null,
      passing_percentage: 70,
      status: 'Published'
    },
    {
      id: 6,
      slug: 'english-communication-for-interviews',
      title: 'Spoken English Clarity for Job Interviews',
      category: 'English Communication',
      description: 'Build everyday interview fluency with simple sentence frames, polite phrasing, filler-word reduction, and confidence drills.',
      level: 'All Levels',
      duration: '6 Modules · 90 mins',
      thumbnail_key: 'english',
      access_type: 'PREMIUM',
      price: 699,
      original_price: 1499,
      passing_percentage: 70,
      status: 'Published'
    },
    {
      id: 7,
      slug: 'freshers-first-interview-launchpad',
      title: 'Freshers Interview Preparation Bootcamp',
      category: 'Freshers Interview Preparation',
      description: 'Turn college projects, internships, and everyday responsibilities into strong interview examples when you have no prior job.',
      level: 'Beginner',
      duration: '4 Modules · 55 mins',
      thumbnail_key: 'freshers',
      access_type: 'FREE',
      price: 0,
      original_price: null,
      passing_percentage: 70,
      status: 'Published'
    },
    {
      id: 8,
      slug: 'resume-and-professional-skills',
      title: 'ATS Resume & Workplace Readiness',
      category: 'Resume & Professional Skills',
      description: 'Align your resume with role keywords, prepare verification documents cleanly, and build punctuality and follow-up habits.',
      level: 'All Levels',
      duration: '3 Modules · 45 mins',
      thumbnail_key: 'resume',
      access_type: 'FREE',
      price: 0,
      original_price: null,
      passing_percentage: 70,
      status: 'Published'
    }
  ];

  const INITIAL_QUESTIONS = [
    {
      id: 1,
      question_text: 'Tell me about yourself and your educational background.',
      category: 'Tell Me About Yourself',
      difficulty: 'Beginner',
      answer_structure: '1. Present: Your name, city, and current status or latest qualification. 2. Past: One relevant project, skill, or prior work duty. 3. Future: Why this role fits what you want to do next.',
      improvement_tips: 'Keep your introduction under 60–75 seconds. Avoid reciting your family details or repeating every line of your resume.',
      status: 'Published'
    },
    {
      id: 2,
      question_text: 'Walk me through your resume in one minute as a fresher.',
      category: 'Tell Me About Yourself',
      difficulty: 'Beginner',
      answer_structure: '1. Headline summary (qualification + key strengths). 2. Practical proof (college event, spreadsheet work, or communication practice). 3. Readiness (languages, shift flexibility, and device setup).',
      improvement_tips: 'Focus on skills that match the job card—such as Hindi/English fluency, Excel, or handling customer queries.',
      status: 'Published'
    },
    {
      id: 3,
      question_text: 'How has your previous experience prepared you for this role?',
      category: 'Tell Me About Yourself',
      difficulty: 'Intermediate',
      answer_structure: '1. Previous role scope (outbound/inbound calls, field visits, or office admin). 2. Key metric or daily target handled. 3. Transferable habit you bring to the new team.',
      improvement_tips: 'State only factual responsibilities you can explain clearly if the interviewer asks follow-up questions.',
      status: 'Published'
    },
    {
      id: 4,
      question_text: 'Why do you want to work in this role and with our team?',
      category: 'HR Questions',
      difficulty: 'Beginner',
      answer_structure: '1. Mention two daily tasks from the job description you enjoy. 2. Connect a skill you already have. 3. Express willingness to learn company processes and grow consistently.',
      improvement_tips: 'Never say "I just need any job." Show you actually read the role responsibilities and shift expectations.',
      status: 'Published'
    },
    {
      id: 5,
      question_text: 'Are you comfortable working rotational shifts or 6 days a week?',
      category: 'HR Questions',
      difficulty: 'Beginner',
      answer_structure: '1. Give a direct Yes/No based on your real availability. 2. Confirm your travel/home setup supports those hours. 3. Ask politely about weekly off rotation and training timings.',
      improvement_tips: 'Be honest upfront. Agreeing to shifts you cannot sustain leads to early drop-off.',
      status: 'Published'
    },
    {
      id: 6,
      question_text: 'What are your salary expectations?',
      category: 'HR Questions',
      difficulty: 'Intermediate',
      answer_structure: '1. Reference the advertised compensation range for the role. 2. Confirm whether you understand fixed pay vs variable incentives. 3. Focus on proving your value in the first 90 days.',
      improvement_tips: 'Separate take-home/fixed pay from incentives before accepting any verbal figure.',
      status: 'Published'
    },
    {
      id: 7,
      question_text: 'What are your top strengths for a customer-facing or team role?',
      category: 'Strengths & Weaknesses',
      difficulty: 'Beginner',
      answer_structure: '1. Name 1–2 concrete strengths (e.g., patient listening, organised follow-ups). 2. Share one short real-life example proving each strength. 3. Link how it helps daily work.',
      improvement_tips: 'Adjectives alone ("I am hardworking") are weak without a 2-sentence example.',
      status: 'Published'
    },
    {
      id: 8,
      question_text: 'What is one area of improvement you are currently working on?',
      category: 'Strengths & Weaknesses',
      difficulty: 'Intermediate',
      answer_structure: '1. Choose a real, non-disqualifying skill gap (e.g., speaking faster in English or Excel shortcuts). 2. Explain the concrete step you are taking to improve. 3. Share recent progress.',
      improvement_tips: 'Avoid cliché fake weaknesses like "I work too hard." Employers value self-awareness and effort.',
      status: 'Published'
    },
    {
      id: 9,
      question_text: 'Tell me about a mistake you made and what you learned from it.',
      category: 'Strengths & Weaknesses',
      difficulty: 'Advanced',
      answer_structure: 'Use STAR: Situation (context) -> Task (responsibility) -> Action (how you owned and fixed it quickly) -> Result (checklist or habit you added afterward).',
      improvement_tips: 'Keep responsibility on yourself without blaming teammates, and spend 70% of your answer on the fix and lesson.',
      status: 'Published'
    },
    {
      id: 10,
      question_text: 'How would you handle an angry customer shouting about a delayed order or refund?',
      category: 'Customer Support',
      difficulty: 'Beginner',
      answer_structure: '1. Listen without interrupting. 2. Acknowledge frustration calmly ("I understand how inconvenient this delay is"). 3. Verify account details, check policy, and give a clear next timeline.',
      improvement_tips: 'Keep your voice lower and steadier than the caller. Never argue or make policy promises you cannot keep.',
      status: 'Published'
    },
    {
      id: 11,
      question_text: 'What is the difference between good customer service and fast ticket closing?',
      category: 'Customer Support',
      difficulty: 'Intermediate',
      answer_structure: '1. Acknowledge speed matters, but repeat calls waste more time. 2. Explain first-contact resolution (solving the root question clearly in one interaction). 3. Mention accurate CRM notes.',
      improvement_tips: 'Show that you understand both Average Handling Time (AHT) and Customer Satisfaction (CSAT).',
      status: 'Published'
    },
    {
      id: 12,
      question_text: 'How do you manage 2–3 simultaneous chat windows without mixing up replies?',
      category: 'Customer Support',
      difficulty: 'Advanced',
      answer_structure: '1. Confirm reading each customer name and issue carefully before typing. 2. Use approved polite holding lines when checking systems. 3. Proofread tone and details before pressing send.',
      improvement_tips: 'Accuracy beats copy-pasting fast. Mention checking order IDs and spelling carefully.',
      status: 'Published'
    },
    {
      id: 13,
      question_text: 'How would you pitch a product or course to someone who says "I am busy right now"?',
      category: 'Sales & Telecalling',
      difficulty: 'Beginner',
      answer_structure: '1. Respect their time immediately ("I understand, I will take just 20 seconds or call at your preferred time"). 2. Ask for a specific callback slot. 3. Log the follow-up accurately.',
      improvement_tips: 'Polite persistence builds trust; forcing a pitch when someone is rushing reduces conversion.',
      status: 'Published'
    },
    {
      id: 14,
      question_text: 'A prospect says your product or fee is too expensive. How do you respond?',
      category: 'Sales & Telecalling',
      difficulty: 'Intermediate',
      answer_structure: '1. Validate their concern without sounding defensive. 2. Ask which feature or outcome matters most to them. 3. Reframe value and explain eligible plans or next steps clearly.',
      improvement_tips: 'Listen for whether "expensive" means budget constraint or unclear value before offering alternatives.',
      status: 'Published'
    },
    {
      id: 15,
      question_text: 'How do you handle rejection after 20–30 unsuccessful cold calls in a row?',
      category: 'Sales & Telecalling',
      difficulty: 'Advanced',
      answer_structure: '1. Separate personal confidence from call outcomes. 2. Review your opening 10 seconds for tone and clarity. 3. Reset with a sip of water and treat the next call freshly.',
      improvement_tips: 'Telecalling managers look for resilience, coachability, and consistent CRM logging.',
      status: 'Published'
    },
    {
      id: 16,
      question_text: 'What would you do if a customer asks a technical or policy question you do not know?',
      category: 'Situational Questions',
      difficulty: 'Beginner',
      answer_structure: '1. Stay calm and never guess or invent an answer. 2. Politely place the customer on brief hold or inform them you are checking with a senior. 3. Return with the verified answer.',
      improvement_tips: 'Employers prefer honesty and escalation discipline over wrong commitments.',
      status: 'Published'
    },
    {
      id: 17,
      question_text: 'How do you manage your tasks when working from home without direct supervision?',
      category: 'Situational Questions',
      difficulty: 'Intermediate',
      answer_structure: '1. Dedicated quiet workspace + backup internet/power check before login. 2. Fixed break discipline and daily checklist. 3. Proactive updates to your team lead.',
      improvement_tips: 'Remote employers care deeply about reliability, quiet background audio, and punctuality.',
      status: 'Published'
    },
    {
      id: 18,
      question_text: 'Describe a time you had to explain something complicated to someone who was confused.',
      category: 'Situational Questions',
      difficulty: 'Advanced',
      answer_structure: 'Use STAR: Identify who was confused -> break down the topic into simple everyday words -> confirm they understood -> highlight the positive result.',
      improvement_tips: 'Checking understanding with a polite question ("Did that step make sense?") stands out strongly.',
      status: 'Published'
    },
    {
      id: 19,
      question_text: 'Speak for 45 seconds in simple, clear English about your daily routine or hometown.',
      category: 'Communication Skills',
      difficulty: 'Beginner',
      answer_structure: '1. Short opening sentence. 2. Three connected points in chronological order. 3. Clean closing sentence without trailing off.',
      improvement_tips: 'Speak slightly slower than normal conversation so every word and ending consonant is clear.',
      status: 'Published'
    },
    {
      id: 20,
      question_text: 'How do you keep your tone polite and energetic during long shifts?',
      category: 'Communication Skills',
      difficulty: 'Intermediate',
      answer_structure: '1. Good posture and smiling slightly while speaking on voice calls. 2. Avoiding slang or abrupt one-word replies. 3. Using customer names respectfully.',
      improvement_tips: 'Record a 30-second mock call on your phone and listen for filler words like "uh", "actually", or "basically".',
      status: 'Published'
    },
    {
      id: 21,
      question_text: 'How do you switch smoothly between Hindi, Marathi, and English when a caller prefers another language?',
      category: 'Communication Skills',
      difficulty: 'Advanced',
      answer_structure: '1. Greet in the company standard language. 2. Notice the caller comfort cue and politely ask permission to switch if supported. 3. Keep terminology accurate across languages.',
      improvement_tips: 'Multilingual clarity is a major strength in Akola, Vidarbha, and Pan-India support teams.',
      status: 'Published'
    }
  ];

  const RECOMMENDED_MODULES = [
    {
      slug: 'freshers-first-interview-launchpad',
      track: 'Freshers Track',
      reason: 'Builds your 60-second introduction and STAR examples before applying for entry-level roles.',
      targetUrl: '/jobs/freshers',
      targetLabel: 'Browse Fresher Jobs'
    },
    {
      slug: 'customer-support-interview-readiness',
      track: 'Customer Support & BPO Track',
      reason: 'Covers voice/chat empathy, escalation rules, and remote setup expectations.',
      targetUrl: '/jobs/customer-support',
      targetLabel: 'Browse Support Openings'
    },
    {
      slug: 'telecalling-and-sales-interview-prep',
      track: 'Telecalling & Sales Track',
      reason: 'Practises opening hooks, objection handling, and follow-up discipline.',
      targetUrl: '/jobs/telecalling',
      targetLabel: 'Browse Telecalling Roles'
    }
  ];

  const SAMPLE_RECENT_ACTIVITY = [
    {
      id: 'sample-1',
      title: 'Reviewed "Tell Me About Yourself" 3-step structure',
      category: 'Tell Me About Yourself',
      timeLabel: 'Sample activity',
      isSample: true
    },
    {
      id: 'sample-2',
      title: 'Started HR Interview Foundations module 1',
      category: 'HR Interview Preparation',
      timeLabel: 'Sample activity',
      isSample: true
    },
    {
      id: 'sample-3',
      title: 'Checked ATS Resume Checklist & Word Template',
      category: 'Resume & Professional Skills',
      timeLabel: 'Sample activity',
      isSample: true
    }
  ];

  function text(value) {
    return String(value == null ? '' : value);
  }

  function escapeHtml(value) {
    return text(value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function formatPrice(amount) {
    const num = Number(amount || 0);
    if (!Number.isFinite(num) || num <= 0) return 'Free';
    return '₹' + num.toLocaleString('en-IN');
  }

  function filterCourses(courses, { category = 'all', level = 'all', access_type = 'all', q = '' } = {}) {
    const query = text(q).trim().toLowerCase();
    return (courses || []).filter(function (course) {
      if (course.status && course.status !== 'Published') return false;
      if (category && category !== 'all' && course.category !== category) return false;
      if (level && level !== 'all' && course.level !== level) return false;
      if (access_type && access_type !== 'all' && String(course.access_type || 'FREE').toUpperCase() !== String(access_type).toUpperCase()) return false;
      if (query) {
        const hay = [course.title, course.category, course.description, course.level, course.access_type].join(' ').toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function filterQuestions(questions, { category = 'all', difficulty = 'all', q = '' } = {}) {
    const query = text(q).trim().toLowerCase();
    return (questions || []).filter(function (question) {
      if (question.status && question.status !== 'Published') return false;
      if (category && category !== 'all' && question.category !== category) return false;
      if (difficulty && difficulty !== 'all' && question.difficulty !== difficulty) return false;
      if (query) {
        const hay = [
          question.question_text,
          question.category,
          question.difficulty,
          question.answer_structure,
          question.improvement_tips
        ].join(' ').toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  return {
    COURSE_CATEGORIES: COURSE_CATEGORIES,
    QUESTION_CATEGORIES: QUESTION_CATEGORIES,
    COURSE_LEVELS: COURSE_LEVELS,
    ACCESS_TYPES: ACCESS_TYPES,
    QUESTION_DIFFICULTIES: QUESTION_DIFFICULTIES,
    INITIAL_COURSES: INITIAL_COURSES,
    INITIAL_QUESTIONS: INITIAL_QUESTIONS,
    RECOMMENDED_MODULES: RECOMMENDED_MODULES,
    SAMPLE_RECENT_ACTIVITY: SAMPLE_RECENT_ACTIVITY,
    escapeHtml: escapeHtml,
    formatPrice: formatPrice,
    filterCourses: filterCourses,
    filterQuestions: filterQuestions
  };
}));
