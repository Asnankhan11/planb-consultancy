/* Interview Academy public landing page (/interview-preparation). */
'use strict';

const { escape: e, faq, absolute } = require('./site-layout');
const academyData = require('./academy-data');
const { renderCourseCard, renderQuestionCard } = require('./academy-components');

const arrowIcon = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';

module.exports = function academyLandingPage() {
  const courses = academyData.INITIAL_COURSES;
  const questions = academyData.INITIAL_QUESTIONS;

  const schema = [
    {
      '@type': 'ItemList',
      name: 'Plan B Careers Interview Academy Courses',
      numberOfItems: courses.length,
      itemListElement: courses.map((course, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: course.title,
        url: absolute('/interview-preparation#courses')
      }))
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: absolute('/') },
        { '@type': 'ListItem', position: 2, name: 'Interview Academy', item: absolute('/interview-preparation') }
      ]
    }
  ];

  const categoryButtons = ['all', ...academyData.COURSE_CATEGORIES].map(cat => {
    const label = cat === 'all' ? 'All Categories' : cat;
    const pressed = cat === 'all' ? 'true' : 'false';
    return `<button type="button" class="filter-chip" data-course-category-filter="${e(cat)}" aria-pressed="${pressed}">${e(label)}</button>`;
  }).join('');

  const questionCategoryOptions = academyData.QUESTION_CATEGORIES.map(cat => `<option value="${e(cat)}">${e(cat)}</option>`).join('');
  const questionDifficultyOptions = academyData.QUESTION_DIFFICULTIES.map(diff => `<option value="${e(diff)}">${e(diff)}</option>`).join('');

  return {
    title: 'Interview Academy: Mock Practice & Courses | Plan B Careers',
    description: 'Get interview ready with Plan B Careers Interview Academy. Explore HR, customer support, telecalling and communication modules plus a searchable question bank.',
    path: '/interview-preparation',
    scripts: ['/js/academy-data.js', '/js/academy-components.js', '/js/academy-client.js'],
    schema,
    body: `
    <section class="academy-hero">
      <div class="page-shell academy-hero-grid">
        <div class="academy-hero-copy">
          <p class="academy-eyebrow">PLAN B CAREERS · INTERVIEW ACADEMY</p>
          <h1>Get Interview Ready. Practice with Confidence.</h1>
          <p class="lead">Learn interview skills, practise with realistic mock interviews and improve your performance with personalised feedback.</p>
          <div class="actions">
            <a class="button academy-btn-gold" href="/dashboard/interview-academy">Start Practising ${arrowIcon}</a>
            <a class="button button-outline" href="#courses">Explore Courses</a>
          </div>
          <dl class="academy-hero-stats" aria-label="Interview Academy Sprint 1 coverage">
            <div><dt>Course Tracks</dt><dd>${courses.length} Categories</dd></div>
            <div><dt>Question Bank</dt><dd>${questions.length} Curated Prompts</dd></div>
            <div><dt>AI Mock Interview</dt><dd>Text &amp; Voice (EN/HI/MR)</dd></div>
          </dl>
        </div>
        <aside class="academy-preview-panel" aria-label="Interview Academy workspace preview">
          <div class="academy-preview-top">
            <span class="academy-badge-navy">Sprint 3 AI Interview Ready</span>
            <span class="academy-badge-live">Text &amp; Voice · EN / HI / MR</span>
          </div>
          <h2>Structured preparation for Akola &amp; remote roles</h2>
          <ul class="academy-preview-list">
            <li><strong>Course Catalogue</strong><span>8 Free &amp; Premium skill tracks across HR, BPO, voice, chat &amp; sales</span></li>
            <li><strong>Multilingual AI Mock Interview</strong><span>Practise via Text or Voice in English, Hindi, or Marathi with English tips</span></li>
            <li><strong>Assessments &amp; Certificates</strong><span>MCQ assessments (default 70% pass) with public verification</span></li>
          </ul>
          <a class="button academy-btn-navy" href="/dashboard/interview-academy">Open Candidate Dashboard ${arrowIcon}</a>
        </aside>
      </div>
    </section>

    <section class="section" id="pillars">
      <div class="page-shell">
        <div class="section-heading">
          <div>
            <h2>Focused preparation across every stage of hiring</h2>
            <p>Each module turns real employer expectations into repeatable speaking and resume habits. Unfinished AI scoring tools are clearly marked Coming Soon.</p>
          </div>
          <a href="/dashboard/interview-academy">Go to Academy Dashboard</a>
        </div>

        <div class="academy-feature-grid">
          <article class="academy-feature-card" id="ai-mock-interview">
            <div class="academy-feature-head">
              <span class="academy-icon-box" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3m-4 0h8"/></svg></span>
              <span class="academy-badge-live">Live · Text &amp; Voice</span>
            </div>
            <h3>AI Mock Interview</h3>
            <p>Choose Text or Voice mode in English, Hindi, or Marathi, review &amp; edit your speech transcript before submitting, get adaptive follow-ups, and receive optional English coaching.</p>
            <a href="/dashboard/interview-academy#aiInterviewStudio">Launch AI Interview Studio</a>
          </article>

          <article class="academy-feature-card" id="interview-practice">
            <div class="academy-feature-head">
              <span class="academy-icon-box" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16v10H7l-3 3V6Z"/></svg></span>
              <span class="academy-badge-live">Live Now</span>
            </div>
            <h3>Interview Practice</h3>
            <p>Build 60-second self-introductions, rehearse STAR examples aloud, and log your readiness inside your candidate dashboard.</p>
            <a href="/dashboard/interview-academy">Launch practice workspace</a>
          </article>

          <article class="academy-feature-card" id="hr-interview-questions">
            <div class="academy-feature-head">
              <span class="academy-icon-box" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 0c0 1.8-2.5 2-2.5 3.8M12 17h.01"/></svg></span>
              <span class="academy-badge-live">Live Now</span>
            </div>
            <h3>HR Interview Questions</h3>
            <p>Prepare transparent answers for salary expectations, rotational shifts, strengths, gaps, and role motivation without memorising scripts.</p>
            <a href="#question-bank">Filter HR questions</a>
          </article>

          <article class="academy-feature-card" id="communication-skills">
            <div class="academy-feature-head">
              <span class="academy-icon-box" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 6v12M7 9v6M17 8v8M3 11v2M21 10v4"/></svg></span>
              <span class="academy-badge-live">Live Now</span>
            </div>
            <h3>Communication Skills</h3>
            <p>Strengthen spoken English sentence structure, Hindi-to-English clarity, active listening, and voice/chat customer etiquette.</p>
            <a href="#courses">Explore communication modules</a>
          </article>

          <article class="academy-feature-card" id="resume-preparation">
            <div class="academy-feature-head">
              <span class="academy-icon-box" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h4"/></svg></span>
              <span class="academy-badge-live">Live Now</span>
            </div>
            <h3>Resume Preparation</h3>
            <p>Pair your interview prep with an ATS-friendly resume using our practical guide and editable Word resume template.</p>
            <a href="/resources/resume-guide">Open Resume Guide &amp; Template</a>
          </article>

          <article class="academy-feature-card" id="career-development-courses">
            <div class="academy-feature-head">
              <span class="academy-icon-box" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 10l9-5 9 5-9 5-9-5Z"/><path d="M7 12.5V17c0 1.8 2.2 3 5 3s5-1.2 5-3v-4.5"/></svg></span>
              <span class="academy-badge-live">Live Now</span>
            </div>
            <h3>Career Development Courses</h3>
            <p>Structured training across HR, Customer Support, Telecalling, Voice, Chat, English, Freshers, and Workplace Skills.</p>
            <a href="#courses">View all ${courses.length} course categories</a>
          </article>
        </div>
      </div>
    </section>

    <section class="section section-muted" id="courses">
      <div class="page-shell">
        <div class="section-heading">
          <div>
            <h2>Career Development Course Catalogue</h2>
            <p>Explore Free &amp; Premium foundational interview tracks. Verified certificates are awarded on completion of mandatory lessons and passing assessments.</p>
          </div>
          <div class="actions">
            <a href="/verify-certificate">Verify a Certificate</a>
            <a href="/dashboard/interview-academy">Open Dashboard</a>
          </div>
        </div>

        <div class="academy-access-filter-row" role="group" aria-label="Filter courses by access type">
          <button type="button" class="filter-chip" data-course-access-filter="all" aria-pressed="true">All Access Types</button>
          <button type="button" class="filter-chip" data-course-access-filter="FREE" aria-pressed="false">Free Courses</button>
          <button type="button" class="filter-chip" data-course-access-filter="PREMIUM" aria-pressed="false">Premium Courses</button>
        </div>
        <div class="filter-chips" role="group" aria-label="Filter courses by category">
          ${categoryButtons}
        </div>
        <p id="academyCourseCount" class="small-note" role="status" aria-live="polite">Showing ${courses.length} of ${courses.length} courses</p>

        <div id="academyCourseGrid" class="academy-course-grid">
          ${courses.map(course => renderCourseCard(course, { heading: 'h3' })).join('\n')}
        </div>
      </div>
    </section>

    <section class="section" id="question-bank">
      <div class="page-shell">
        <div class="section-heading">
          <div>
            <h2>Searchable Interview Question Bank</h2>
            <p>Filter ${questions.length} practical interview questions by category or difficulty, then expand suggested structures and tips.</p>
          </div>
          <a href="/resources/interview-preparation">Read 60-minute prep guide</a>
        </div>

        <form id="questionBankFilters" class="job-search-panel academy-qb-filters" role="search" aria-label="Filter interview questions">
          <div class="filter-fields academy-qb-fields">
            <div>
              <label for="qbSearch">Search questions or keywords</label>
              <input id="qbSearch" type="search" maxlength="160" placeholder="e.g. angry customer, salary, fresher, STAR">
            </div>
            <div>
              <label for="qbCategory">Question category</label>
              <select id="qbCategory">
                <option value="all">All 7 categories</option>
                ${questionCategoryOptions}
              </select>
            </div>
            <div>
              <label for="qbDifficulty">Difficulty</label>
              <select id="qbDifficulty">
                <option value="all">All levels</option>
                ${questionDifficultyOptions}
              </select>
            </div>
          </div>
          <div class="academy-qb-toolbar">
            <p id="qbCount" class="small-note" role="status" aria-live="polite">Showing ${questions.length} of ${questions.length} questions</p>
            <button type="button" id="qbReset" class="text-button">Reset filters</button>
          </div>
        </form>

        <div id="questionBankGrid" class="academy-question-grid">
          ${questions.map(q => renderQuestionCard(q, { heading: 'h3' })).join('\n')}
        </div>
        <div id="qbEmpty" class="empty-state" hidden>
          <h3>No interview questions match those filters.</h3>
          <p>Try clearing your search keyword or switching to All 7 categories.</p>
          <button type="button" id="qbEmptyReset" class="button">Show all questions</button>
        </div>
      </div>
    </section>

    <section class="section section-muted" id="how-it-works">
      <div class="page-shell">
        <div class="section-heading">
          <div>
            <h2>How It Works</h2>
            <p>A repeatable preparation loop designed for Akola, Vidarbha, and remote job seekers.</p>
          </div>
          <a href="/jobs">Browse current job openings</a>
        </div>
        <ol class="career-steps academy-steps">
          <li><div><h3>Choose your job track</h3><p>Pick HR, Customer Support, Telecalling, Voice, Chat, or Freshers based on the jobs you are targeting.</p></div></li>
          <li><div><h3>Review answer frameworks</h3><p>Study structured response outlines and communication tips instead of memorising generic scripts.</p></div></li>
          <li><div><h3>Practise &amp; track progress</h3><p>Mark completed courses and practised questions inside your Interview Academy Dashboard.</p></div></li>
        </ol>
      </div>
    </section>

    <section class="section" id="faq">
      <div class="page-shell home-faq">
        <div class="section-heading">
          <div>
            <h2>Frequently Asked Questions</h2>
            <p>Clear scope on what Sprint 1 covers and what is planned next.</p>
          </div>
          <a href="/contact">Talk to our Akola team</a>
        </div>
        ${faq([
          ['Is the AI Mock Interview live right now?', 'Yes. Protected Text-based and Voice-based AI Mock Interviews are live on the Candidate Dashboard (/dashboard/interview-academy) in English, Hindi, and Marathi with editable speech transcripts, text fallback, and optional English coaching for Hindi/Marathi practice. Browser speech synthesis voices depend on your OS/browser support, and raw audio is never stored.'],
          ['How do Free vs Premium courses and certificates work?', 'Free courses allow instant enrolment without payment. Premium courses keep full lessons locked server-side until payment is verified or authorised. Any eligible course awards a verifiable certificate only after enrolment, mandatory lesson completion, and passing the configured assessment (default 70%).'],
          ['How can employers verify a Plan B Careers certificate?', 'Every issued certificate includes a unique certificate ID and a public verification link at /verify-certificate showing candidate name, course, completion date, and assessment result.'],
          ['Can I combine Interview Academy with live Akola guidance?', 'Yes. You can browse current roles on the Jobs page, download our ATS resume template, or contact our team near City Kotwali, Akola for in-person or WhatsApp career support.']
        ])}
      </div>
    </section>
    `
  };
};
