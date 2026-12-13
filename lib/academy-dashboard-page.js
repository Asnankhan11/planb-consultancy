/* Interview Academy Candidate Dashboard (/dashboard/interview-academy). */
'use strict';

const { escape: e } = require('./site-layout');
const academyData = require('./academy-data');
const { renderCourseCard, renderQuestionCard } = require('./academy-components');

const arrowIcon = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';

module.exports = function academyDashboardPage() {
  const courses = academyData.INITIAL_COURSES;
  const questions = academyData.INITIAL_QUESTIONS;
  const recommended = academyData.RECOMMENDED_MODULES;
  const sampleActivity = academyData.SAMPLE_RECENT_ACTIVITY;

  const categoryQuickButtons = ['all', ...academyData.QUESTION_CATEGORIES].map(cat => {
    const label = cat === 'all' ? 'All Categories' : cat;
    const pressed = cat === 'all' ? 'true' : 'false';
    return `<button type="button" class="filter-chip" data-dash-qcat="${e(cat)}" aria-pressed="${pressed}">${e(label)}</button>`;
  }).join('');

  return {
    title: 'Candidate Dashboard · Interview Academy | Plan B Careers',
    description: 'Track your interview preparation progress, enrolled course modules, question bank practice, and recommended tracks on Plan B Careers Interview Academy.',
    path: '/dashboard/interview-academy',
    noindex: true,
    scripts: ['/js/academy-data.js', '/js/academy-components.js', '/js/academy-voice.js', '/js/academy-client.js'],
    body: `
    <section class="academy-dash-hero">
      <div class="page-shell academy-dash-header">
        <div>
          <p class="academy-eyebrow">INTERVIEW ACADEMY · CANDIDATE WORKSPACE</p>
          <h1>Welcome to your Interview Academy Dashboard</h1>
          <p class="lead">Track your readiness, work through role-focused course modules, and practise high-frequency interview questions at your own pace.</p>
        </div>
        <div class="academy-dash-top-actions">
          <a class="button academy-btn-gold" href="/interview-preparation">Academy Overview</a>
          <a class="button button-outline" href="/verify-certificate">Verify Certificate</a>
          <a class="button button-outline" href="/dashboard">My Saved Jobs</a>
        </div>
      </div>
    </section>

    <div class="page-shell section academy-dash-shell" id="academyDashboardApp">
      <div class="notice academy-demo-banner" role="status">
        <strong>Verified Progress vs Sample Data:</strong> Course enrolments, lesson completions, MCQ assessments, payment authorisation status, and certificates sync securely with our backend database. Unauthenticated quick previews &amp; question bookmarks marked <em>Sample</em> use browser storage for display only and cannot unlock premium lessons or certificates.
      </div>

      <section class="academy-metrics-grid" aria-label="Preparation progress summary">
        <article class="academy-metric-card">
          <div class="academy-metric-head">
            <h2>Profile Completion</h2>
            <span class="academy-metric-value" id="dashProfilePct">50%</span>
          </div>
          <div class="academy-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50" aria-labelledby="dashProfilePct">
            <div class="academy-progress-fill" id="dashProfileBar" style="width: 50%"></div>
          </div>
          <p class="small-note">Complete your 4 readiness steps below to reach 100% preparation profile.</p>
          <ul class="academy-checklist" id="dashChecklist">
            <li><label><input type="checkbox" data-readiness-step="target_role" checked> Selected target job track</label></li>
            <li><label><input type="checkbox" data-readiness-step="resume_checked" checked> Reviewed ATS resume guide &amp; template</label></li>
            <li><label><input type="checkbox" data-readiness-step="intro_practised"> Practised 60-second introduction</label></li>
            <li><label><input type="checkbox" data-readiness-step="core_questions"> Completed 5 question bank prompts</label></li>
          </ul>
        </article>

        <article class="academy-metric-card">
          <div class="academy-metric-head">
            <h2>Interview Prep Progress</h2>
            <span class="academy-metric-value" id="dashPrepPct">15%</span>
          </div>
          <div class="academy-progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="15" aria-labelledby="dashPrepPct">
            <div class="academy-progress-fill is-gold" id="dashPrepBar" style="width: 15%"></div>
          </div>
          <dl class="academy-mini-stats">
            <div><dt>Courses Started</dt><dd id="dashCoursesCount">0 / ${courses.length}</dd></div>
            <div><dt>Questions Practised</dt><dd id="dashQuestionsCount">0 / ${questions.length}</dd></div>
            <div><dt>AI Mock Interview</dt><dd>Coming Soon</dd></div>
          </dl>
        </article>

        <article class="academy-metric-card">
          <div class="academy-metric-head">
            <h2>Learning Progress</h2>
            <span class="academy-badge-navy" id="dashDataSourceBadge">Sample + Local Browser</span>
          </div>
          <div class="academy-skill-bars">
            <div><div class="academy-skill-label"><span>HR &amp; Self-Introduction</span><span id="progHr">25%</span></div><div class="academy-progress-track"><div class="academy-progress-fill" id="progHrBar" style="width:25%"></div></div></div>
            <div><div class="academy-skill-label"><span>Customer Support &amp; Process</span><span id="progSupport">15%</span></div><div class="academy-progress-track"><div class="academy-progress-fill" id="progSupportBar" style="width:15%"></div></div></div>
            <div><div class="academy-skill-label"><span>Sales &amp; Telecalling</span><span id="progSales">10%</span></div><div class="academy-progress-track"><div class="academy-progress-fill" id="progSalesBar" style="width:10%"></div></div></div>
          </div>
          <p class="small-note">Updates automatically as you enrol in courses or mark questions practised.</p>
        </article>
      </section>

      <section class="academy-dash-split">
        <div class="academy-dash-main">
          <section class="academy-panel" id="courseLearningWorkspace" aria-labelledby="dash-workspace-heading">
            <div class="academy-panel-head">
              <div>
                <h2 id="dash-workspace-heading">Course Workspace: Lessons, Assessment &amp; Certificate</h2>
                <p class="small-note" id="workspaceSubheading">Select "Open Lessons &amp; Exam" on any course below to inspect lessons, complete mandatory steps, and attempt the graded assessment.</p>
              </div>
              <span class="academy-badge-navy" id="workspaceAccessBadge">Select a Course</span>
            </div>
            <div id="workspaceBody" class="mt-4">
              <div class="empty-state">
                <p>No course selected yet. Choose a Free or Premium course from <strong>Available Courses</strong> below, or enrol using the side panel to start verified lesson tracking and earn a certificate.</p>
              </div>
            </div>
          </section>

          <section class="academy-panel" id="aiInterviewStudio" aria-labelledby="dash-ai-heading">
            <div class="academy-panel-head">
              <div>
                <h2 id="dash-ai-heading">Multilingual AI Mock Interview Studio (Text &amp; Voice)</h2>
                <p class="small-note">Practise in English, Hindi, or Marathi via Text or Voice mode. Speech answers appear as an editable transcript before grading—raw audio is never stored.</p>
              </div>
              <span class="academy-badge-navy" id="aiQuotaBadge">Protected Candidate AI</span>
            </div>

            <div id="aiAuthGateNotice" class="notice mt-3">
              <strong>Enrolled Session Required:</strong> Enrol in any course (or resume your session with your <code>PBA-...</code> reference on the right) to unlock your protected AI Mock Interview quota.
            </div>

            <form id="aiSessionSetupForm" class="academy-ai-setup mt-4" hidden>
              <div class="field">
                <span class="academy-field-legend">1. Choose Interaction Mode *</span>
                <div class="academy-mode-cards" role="radiogroup" aria-label="Interview interaction mode">
                  <label class="academy-mode-card">
                    <input type="radio" name="mode" value="TEXT" checked>
                    <span><strong>Text-based AI Interview</strong><small>Read questions and write structured answers in your chosen language.</small></span>
                  </label>
                  <label class="academy-mode-card">
                    <input type="radio" name="mode" value="VOICE">
                    <span><strong>Voice-based AI Interview</strong><small>Hear questions aloud, speak via microphone, review/edit transcript, or use text fallback.</small></span>
                  </label>
                </div>
              </div>

              <div class="academy-form-row">
                <div class="field">
                  <label for="aiLanguageSelect">2. Interview Language *</label>
                  <select id="aiLanguageSelect" name="language" required>
                    <option value="en">English (en-IN)</option>
                    <option value="hi">हिन्दी · Hindi (hi-IN)</option>
                    <option value="mr">मराठी · Marathi (mr-IN)</option>
                  </select>
                </div>
                <div class="field">
                  <label for="aiTrackSelect">3. Role Track *</label>
                  <select id="aiTrackSelect" name="role_track" required>
                    <option value="HR Interview Preparation">HR Interview Preparation</option>
                    <option value="Customer Support Interview">Customer Support Interview</option>
                    <option value="Telecalling &amp; Sales Interview">Telecalling &amp; Sales Interview</option>
                  </select>
                </div>
              </div>

              <div class="academy-form-row">
                <div class="field">
                  <label for="aiQuestionCount">Questions in Session</label>
                  <select id="aiQuestionCount" name="total_questions">
                    <option value="3" selected>3 Questions (Recommended)</option>
                    <option value="4">4 Questions</option>
                    <option value="5">5 Questions</option>
                  </select>
                </div>
                <div id="aiEnglishCoachingWrap" class="field academy-checkbox-field" hidden>
                  <label class="academy-check-label">
                    <input id="aiEnglishCoaching" name="english_coaching" type="checkbox" checked>
                    <span>Include English improvement suggestions (suggested professional English answer, vocabulary &amp; grammar tips)</span>
                  </label>
                </div>
              </div>

              <p id="aiSpeechCapabilityNote" class="small-note"></p>
              <button type="submit" id="startAiSessionBtn" class="button academy-btn-gold">Start AI Mock Interview</button>
            </form>

            <div id="aiInterviewActiveRoom" class="academy-ai-room mt-4" hidden>
              <div class="academy-ai-qbox">
                <div class="academy-card-head">
                  <div>
                    <span class="academy-pill" id="aiRoomMeta">Question 1</span>
                    <span class="academy-badge-navy" id="aiRoomProvider">Structured Coach</span>
                  </div>
                  <div class="actions" id="aiVoiceSpeakControls" hidden>
                    <button type="button" id="aiSpeakQuestionBtn" class="button button-outline">Speak Question</button>
                    <button type="button" id="aiStopSpeakBtn" class="button button-outline">Stop Audio</button>
                  </div>
                </div>
                <h3 id="aiCurrentQuestionText" class="mt-3">Question text</h3>
                <p id="aiVoicePlaybackStatus" class="small-note" hidden></p>
              </div>

              <div id="aiVoiceRecorderBar" class="academy-voice-bar mt-3" hidden>
                <div class="actions">
                  <button type="button" id="aiMicStartBtn" class="button academy-btn-navy">Start Microphone Response</button>
                  <button type="button" id="aiMicStopBtn" class="button button-outline" disabled>Stop Recording</button>
                </div>
                <p id="aiMicStatus" class="small-note" role="status">Click Start Microphone Response to dictate your answer, or type directly below (text fallback always active).</p>
                <p id="aiInterimTranscript" class="academy-interim-line" hidden></p>
              </div>

              <form id="aiAnswerForm" class="academy-enroll-form mt-3">
                <div class="field">
                  <label for="aiAnswerInput">Your Answer Transcript (Review &amp; Edit Before Submitting) *</label>
                  <textarea id="aiAnswerInput" name="answer_text" rows="4" required maxlength="4000" placeholder="Speak via microphone above or write/edit your complete interview response here..."></textarea>
                </div>
                <div class="actions">
                  <button type="submit" id="submitAiAnswerBtn" class="button academy-btn-navy">Submit Answer for AI Evaluation</button>
                  <button type="button" id="finishAiSessionBtn" class="button button-outline">End &amp; Generate Final Report</button>
                </div>
              </form>

              <div id="aiTurnFeedback" class="mt-4" hidden></div>
              <div id="aiFinalReportBox" class="mt-4" hidden></div>
            </div>

            <div id="aiPastSessionsWrap" class="mt-4" hidden>
              <h3>Recent AI Interview Sessions</h3>
              <ul id="aiPastSessionsList" class="academy-session-list"></ul>
            </div>
          </section>

          <section class="academy-panel" aria-labelledby="dash-courses-heading">
            <div class="academy-panel-head">
              <div>
                <h2 id="dash-courses-heading">Available Courses (Free &amp; Premium)</h2>
                <p class="small-note">All ${courses.length} tracks from the Plan B Careers Interview Academy curriculum.</p>
              </div>
              <button type="button" class="text-button" id="resetAcademyProgress">Reset local progress</button>
            </div>
            <div class="academy-access-filter-row" role="group" aria-label="Filter dashboard courses by access type">
              <button type="button" class="filter-chip" data-dash-access="all" aria-pressed="true">All</button>
              <button type="button" class="filter-chip" data-dash-access="FREE" aria-pressed="false">Free</button>
              <button type="button" class="filter-chip" data-dash-access="PREMIUM" aria-pressed="false">Premium</button>
            </div>
            <div id="dashCourseGrid" class="academy-course-grid is-two-col">
              ${courses.map(course => renderCourseCard(course, { heading: 'h3', workspaceMode: true })).join('\n')}
            </div>
          </section>

          <section class="academy-panel" id="practice" aria-labelledby="dash-qb-heading">
            <div class="academy-panel-head">
              <div>
                <h2 id="dash-qb-heading">Interview Question Categories &amp; Practice</h2>
                <p class="small-note">Pick any of the 7 categories to review answer structures and mark questions practised.</p>
              </div>
            </div>
            <div class="filter-chips" role="group" aria-label="Filter dashboard questions by category">
              ${categoryQuickButtons}
            </div>
            <div class="field academy-dash-search">
              <label for="dashQuestionSearch">Search question bank</label>
              <input id="dashQuestionSearch" type="search" maxlength="160" placeholder="Search by topic, e.g. shift, customer, salary, strengths">
            </div>
            <div id="dashQuestionGrid" class="academy-question-grid is-one-col">
              ${questions.slice(0, 8).map(q => renderQuestionCard(q, { heading: 'h3' })).join('\n')}
            </div>
          </section>
        </div>

        <aside class="academy-dash-side">
          <section class="academy-panel" id="candidateSessionBox" aria-labelledby="dash-enroll-heading">
            <h2 id="dash-enroll-heading">Course Enrolment &amp; Candidate Session</h2>
            <p class="small-note">Enrol in a Free or Premium course. Premium courses lock paid lessons until payment verification is recorded.</p>
            <div id="candidateSessionSummary" hidden class="academy-session-card"></div>

            <form id="academyEnrollForm" class="academy-enroll-form">
              <div class="field">
                <label for="enrollName">Full Name *</label>
                <input id="enrollName" name="candidate_name" type="text" required maxlength="120" autocomplete="name" placeholder="Your full name">
              </div>
              <div class="field">
                <label for="enrollEmail">Email Address *</label>
                <input id="enrollEmail" name="candidate_email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com">
              </div>
              <div class="field">
                <label for="enrollMobile">Mobile Number *</label>
                <input id="enrollMobile" name="candidate_mobile" type="tel" required maxlength="18" autocomplete="tel" placeholder="10-digit Indian mobile">
              </div>
              <div class="field">
                <label for="enrollCourse">Select Course *</label>
                <select id="enrollCourse" name="course_id" required>
                  ${courses.map(c => `<option value="${e(c.id)}">${e(c.title)} (${c.access_type === 'PREMIUM' ? academyData.formatPrice(c.price) : 'FREE'})</option>`).join('')}
                </select>
              </div>
              <button type="submit" class="button academy-btn-navy" style="width:100%">Request Course Enrolment</button>
            </form>
            <div id="enrollResult" role="status" aria-live="polite" hidden></div>

            <details class="academy-resume-box mt-4">
              <summary>Already enrolled? Resume session with reference</summary>
              <form id="resumeSessionForm" class="academy-enroll-form">
                <div class="field">
                  <label for="resumeEmail">Enrolled Email *</label>
                  <input id="resumeEmail" name="candidate_email" type="email" required maxlength="254" autocomplete="email" placeholder="you@example.com">
                </div>
                <div class="field">
                  <label for="resumeRef">Enrolment Reference (PBA-...) *</label>
                  <input id="resumeRef" name="enrollment_ref" type="text" required maxlength="40" placeholder="e.g. PBA-A1B2C3D4">
                </div>
                <button type="submit" class="button button-outline" style="width:100%">Resume Verified Session</button>
              </form>
              <div id="resumeResult" role="status" aria-live="polite" hidden></div>
            </details>
          </section>

          <section class="academy-panel" id="earnedCertificatesPanel" aria-labelledby="dash-certs-heading">
            <h2 id="dash-certs-heading">Verified Certificates</h2>
            <p class="small-note">Issued automatically only when enrolled, mandatory lessons are 100% done, and your assessment passes.</p>
            <div id="dashCertificatesList" class="mt-2">
              <p class="small-note">No certificates verified in the current session yet.</p>
            </div>
          </section>

          <section class="academy-panel" aria-labelledby="dash-activity-heading">
            <div class="academy-panel-head">
              <h2 id="dash-activity-heading">Recent Practice Activity</h2>
              <span class="academy-badge-coming">Includes Sample Data</span>
            </div>
            <ul class="academy-activity-list" id="dashActivityList">
              ${sampleActivity.map(item => `<li><strong>${e(item.title)}</strong><span>${e(item.category)} · ${e(item.timeLabel)}</span></li>`).join('')}
            </ul>
          </section>

          <section class="academy-panel" aria-labelledby="dash-recommended-heading">
            <h2 id="dash-recommended-heading">Recommended Learning Modules</h2>
            <p class="small-note">Align your preparation directly with active Plan B Careers openings.</p>
            <div class="academy-rec-list">
              ${recommended.map(item => `
                <article class="academy-rec-card">
                  <p class="academy-course-cat">${e(item.track)}</p>
                  <h3>${e((courses.find(c => c.slug === item.slug) || {}).title || item.track)}</h3>
                  <p class="small-note">${e(item.reason)}</p>
                  <a class="academy-inline-link" href="${e(item.targetUrl)}">${e(item.targetLabel)} ${arrowIcon}</a>
                </article>
              `).join('')}
            </div>
          </section>

        </aside>
      </section>
    </div>
    `
  };
};
